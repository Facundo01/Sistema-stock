const { Op } = require('sequelize');
const producto = require('../models/producto');
const lote = require('../models/lote');
const compra = require('../models/compra');
const { registrarAuditoria } = require('./auditoriaController');

// Convierte una cantidad desde unidadOrigen hacia unidadDestino (ej. 200 g -> 0.2 kg, 500 ml -> 0.5 L)
const convertirUnidades = (cantidad, unidadOrigen, unidadDestino) => {
  const cant = Number(cantidad);
  const orig = (unidadOrigen || '').trim().toLowerCase();
  const dest = (unidadDestino || '').trim().toLowerCase();

  // Si origen y destino coinciden, no requiere conversión
  if (orig === dest) return { ok: true, valor: cant };

  // Masa: g <-> kg
  if (orig === 'g' && dest === 'kg') return { ok: true, valor: cant / 1000 };
  if (orig === 'kg' && dest === 'g') return { ok: true, valor: cant * 1000 };

  // Volumen: ml <-> l / litros
  const esMl = orig === 'ml';
  const esL = orig === 'l' || orig === 'litro' || orig === 'litros';
  const destEsMl = dest === 'ml';
  const destEsL = dest === 'l' || dest === 'litro' || dest === 'litros';

  if (esMl && destEsL) return { ok: true, valor: cant / 1000 };
  if (esL && destEsMl) return { ok: true, valor: cant * 1000 };

  // Unidades incompatibles (ej. unidad vs kg)
  return {
    ok: false,
    mensaje: `No se puede convertir automáticamente de "${unidadOrigen}" a "${unidadDestino}".`,
  };
};

// Descuenta stock de un producto siguiendo estrictamente el orden FIFO (primero en vencer / entrar, primero en salir)
const descontarStockFIFO = async ({ id_producto, cantidadSolicitada, unidadSolicitada, transaction }) => {
  const prod = await producto.findByPk(id_producto, { transaction });
  if (!prod) {
    throw new Error('Producto no encontrado en el inventario.');
  }

  // Convertir la cantidad solicitada a la unidad base del producto
  const conv = convertirUnidades(cantidadSolicitada, unidadSolicitada, prod.unidad_base);
  if (!conv.ok) {
    throw new Error(conv.mensaje);
  }

  const cantidadEnBase = Number(conv.valor.toFixed(4));
  const stockDisponible = Number(Number(prod.stock_actual).toFixed(4));

  // Verificar que el stock total alcance antes de tocar lotes
  if (stockDisponible < cantidadEnBase) {
    throw new Error(
      `Stock insuficiente de "${prod.nombre_producto}". Disponible: ${stockDisponible} ${prod.unidad_base}, requerido: ${cantidadEnBase} ${prod.unidad_base}.`
    );
  }

  // Busca lotes con saldo > 0 ordenados por: 1) vencimiento más próximo (nulos al final), 2) fecha de ingreso más antigua
  const lotesDisponibles = await lote.findAll({
    where: {
      id_producto,
      cantidad_actual: { [Op.gt]: 0 },
    },
    order: [
      ['fecha_vencimiento', 'ASC'],
      ['fecha_adquisicion', 'ASC'],
      ['id_lote', 'ASC'],
    ],
    transaction,
  });

  let restantePorDescontar = cantidadEnBase;
  const trazabilidadLotes = [];

  // Ir consumiendo cada lote disponible hasta cubrir la cantidad requerida
  for (const itemLote of lotesDisponibles) {
    if (restantePorDescontar <= 0) break;
    const saldoLote = Number(itemLote.cantidad_actual);
    const aDescontarDeEsteLote = Math.min(saldoLote, restantePorDescontar);

    itemLote.cantidad_actual = Number((saldoLote - aDescontarDeEsteLote).toFixed(4));
    await itemLote.save({ transaction });

    restantePorDescontar = Number((restantePorDescontar - aDescontarDeEsteLote).toFixed(4));
    const vtoTexto = itemLote.fecha_vencimiento ? ` (Vto: ${itemLote.fecha_vencimiento})` : ' (Natural/Fresco)';
    trazabilidadLotes.push(`${itemLote.numero_lote}${vtoTexto}: -${aDescontarDeEsteLote} ${prod.unidad_base}`);
  }

  // Si existía stock legado previo sin lote cargado, igual descuenta el saldo total del producto
  if (restantePorDescontar > 0) {
    trazabilidadLotes.push(`Stock general previo: -${restantePorDescontar} ${prod.unidad_base}`);
  }

  // Actualizar el stock total consolidado del producto
  prod.stock_actual = Number(Math.max(0, stockDisponible - cantidadEnBase).toFixed(4));
  await prod.save({ transaction });

  return {
    producto: prod,
    cantidadDescontadaBase: cantidadEnBase,
    detalleLotes: trazabilidadLotes.join(' | '),
  };
};

// Lista todos los productos con sus lotes activos ordenados FIFO y filtro de búsqueda opcional (?buscar=pollo)
const obtenerProductos = async (req, res) => {
  try {
    const { buscar, categoria } = req.query;
    const where = {};

    // Aplicar filtro de búsqueda por nombre o descripción
    if (buscar && buscar.trim()) {
      where[Op.or] = [
        { nombre_producto: { [Op.iLike]: `%${buscar.trim()}%` } },
        { descripcion: { [Op.iLike]: `%${buscar.trim()}%` } },
      ];
    }

    // Filtrar por categoría (INDUSTRIAL / NATURAL) si no se pide TODAS
    if (categoria && categoria !== 'TODAS') {
      where.categoria = categoria;
    }

    // Consultar catálogo incluyendo lotes con saldo positivo ordenados por FIFO
    const productos = await producto.findAll({
      where,
      include: [
        {
          model: lote,
          where: { cantidad_actual: { [Op.gt]: 0 } },
          required: false,
          order: [
            ['fecha_vencimiento', 'ASC'],
            ['fecha_adquisicion', 'ASC'],
          ],
        },
      ],
      order: [['nombre_producto', 'ASC']],
    });

    res.json(productos);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ mensaje: 'Error al obtener el inventario de productos.' });
  }
};

// Crea un producto nuevo o suma ingreso/compra generando su lote FIFO (industrial o natural)
const crearOSumarProducto = async (req, res) => {
  try {
    const {
      nombre_producto,
      categoria = 'INDUSTRIAL',
      descripcion,
      unidad_base,
      stock_minimo = 0,
      cantidad_ingresada,
      numero_lote,
      fecha_vencimiento,
      es_natural_sin_vencimiento = false,
      proveedor_origen,
      observacion,
    } = req.body;

    // Validar campos básicos obligatorios y cantidad positiva
    if (!nombre_producto || !unidad_base || !cantidad_ingresada || Number(cantidad_ingresada) <= 0) {
      return res.status(400).json({
        mensaje: 'Nombre, unidad base y una cantidad ingresada mayor a cero son obligatorios.',
      });
    }

    // Exigir lote y fecha de vencimiento cuando el producto es industrial
    const esNatural = categoria === 'NATURAL' || Boolean(es_natural_sin_vencimiento);
    if (!esNatural && (!numero_lote || !fecha_vencimiento)) {
      return res.status(400).json({
        mensaje: 'Para productos industriales es obligatorio indicar el número de lote y la fecha de vencimiento.',
      });
    }

    // Generar código de lote automático si no se ingresó manualmente
    const cant = Number(cantidad_ingresada);
    const hoyStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const codigoLoteFinal =
      numero_lote && numero_lote.trim()
        ? numero_lote.trim().toUpperCase()
        : `${esNatural ? 'NAT' : 'LOT'}-${hoyStr}-${Math.floor(100 + Math.random() * 900)}`;

    // Busca si el producto ya existe con mismo nombre y unidad
    let prod = await producto.findOne({
      where: {
        nombre_producto: { [Op.iLike]: nombre_producto.trim() },
        unidad_base: unidad_base.trim(),
      },
    });

    // Crear el producto si es nuevo o acumular el stock si ya existía
    let esNuevo = false;
    if (!prod) {
      esNuevo = true;
      prod = await producto.create({
        nombre_producto: nombre_producto.trim(),
        categoria: esNatural ? 'NATURAL' : 'INDUSTRIAL',
        descripcion: descripcion || '',
        unidad_base: unidad_base.trim(),
        stock_minimo: Number(stock_minimo) || 0,
        stock_actual: cant,
      });
    } else {
      prod.stock_actual = Number((Number(prod.stock_actual) + cant).toFixed(4));
      if (stock_minimo !== undefined && Number(stock_minimo) >= 0) {
        prod.stock_minimo = Number(stock_minimo);
      }
      if (descripcion) prod.descripcion = descripcion;
      await prod.save();
    }

    // Registra el lote físico para trazabilidad FIFO
    const nuevoLote = await lote.create({
      id_producto: prod.id_producto,
      numero_lote: codigoLoteFinal,
      es_natural_sin_vencimiento: esNatural && !fecha_vencimiento,
      fecha_adquisicion: new Date(),
      fecha_vencimiento: fecha_vencimiento || null,
      cantidad_inicial: cant,
      cantidad_actual: cant,
      proveedor_origen: proveedor_origen || null,
    });

    // Registra la compra en el historial
    await compra.create({
      id_producto: prod.id_producto,
      id_usuario: req.usuario.id_usuario,
      numero_lote: codigoLoteFinal,
      fecha_vencimiento: fecha_vencimiento || null,
      cantidad_ingresada: cant,
      unidad_base: prod.unidad_base,
      observacion: observacion || (esNuevo ? 'Alta inicial de producto' : 'Reposición de stock'),
    });

    // Registrar movimiento en auditoría
    await registrarAuditoria({
      req,
      categoria: 'INVENTARIO_FIFO',
      accion: esNuevo ? 'ALTA_PRODUCTO_LOTE' : 'INGRESO_COMPRA_LOTE',
      modulo: 'INVENTARIO',
      detalle: `${esNuevo ? 'Creó' : 'Sumó'} ${cant} ${prod.unidad_base} de "${prod.nombre_producto}" (${prod.categoria}) | Lote: ${codigoLoteFinal}${fecha_vencimiento ? ` | Vto: ${fecha_vencimiento}` : ' | Fresco sin vto'}`,
    });

    res.status(201).json({
      mensaje: esNuevo
        ? `Producto "${prod.nombre_producto}" creado con lote ${codigoLoteFinal}.`
        : `Ingreso registrado en "${prod.nombre_producto}" (Lote ${codigoLoteFinal}).`,
      producto: prod,
      lote: nuevoLote,
    });
  } catch (error) {
    console.error('Error al registrar producto/lote:', error);
    res.status(500).json({ mensaje: 'Error al guardar el producto y su lote FIFO.' });
  }
};

// Elimina un producto del catálogo y audita la baja
const eliminarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const prod = await producto.findByPk(id);
    if (!prod) {
      return res.status(404).json({ mensaje: 'Producto no encontrado.' });
    }

    const nombre = prod.nombre_producto;
    await prod.destroy();

    // Auditar la eliminación del producto
    await registrarAuditoria({
      req,
      categoria: 'INVENTARIO_FIFO',
      accion: 'ELIMINAR_PRODUCTO',
      modulo: 'INVENTARIO',
      detalle: `Eliminó el producto "${nombre}" (ID ${id}) del catálogo.`,
    });

    res.json({ mensaje: `Producto "${nombre}" eliminado correctamente.` });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ mensaje: 'No se pudo eliminar el producto (puede tener consumos históricos asociados).' });
  }
};

// Obtiene historial de compras y resumen mensual
const obtenerHistorialCompras = async (req, res) => {
  try {
    const usuario = require('../models/usuario');

    // Consultar todas las compras con producto y usuario que cargó el ingreso
    const compras = await compra.findAll({
      include: [
        { model: producto, attributes: ['nombre_producto', 'categoria', 'unidad_base'] },
        { model: usuario, attributes: ['name', 'surname', 'rol'] },
      ],
      order: [['fecha_compra', 'DESC']],
    });

    // Agrupar cantidad de operaciones y unidades ingresadas por mes (YYYY-MM)
    const resumenMensualMap = {};
    compras.forEach((c) => {
      const mes = new Date(c.fecha_compra).toISOString().slice(0, 7);
      if (!resumenMensualMap[mes]) {
        resumenMensualMap[mes] = { mes, cantidad_operaciones: 0, total_unidades: 0 };
      }
      resumenMensualMap[mes].cantidad_operaciones += 1;
      resumenMensualMap[mes].total_unidades += Number(c.cantidad_ingresada || 0);
    });

    res.json({
      compras,
      resumenMensual: Object.values(resumenMensualMap),
    });
  } catch (error) {
    console.error('Error al obtener historial de compras:', error);
    res.status(500).json({ mensaje: 'Error al consultar el historial de compras.' });
  }
};

module.exports = {
  convertirUnidades,
  descontarStockFIFO,
  obtenerProductos,
  crearOSumarProducto,
  eliminarProducto,
  obtenerHistorialCompras,
};