const Producto = require('../models/producto');
const Compra = require('../models/compra');
const usuario = require('../models/usuario');
const { registrarAuditoria } = require('./auditoriaController');

// Crea un producto nuevo o suma stock a uno existente, registra en "compras"
// y deja constancia en "auditorias".
exports.crearProducto = async (req, res) => {
  try {
    const { nombre_producto, descripcion, stock_minimo, stock_actual, unidad_base, observacion } = req.body;

    if (!nombre_producto || stock_minimo === undefined || stock_actual === undefined || !unidad_base) {
      return res.status(400).json({ mensaje: 'Todos los campos de stock y unidad son obligatorios.' });
    }

    const cantidadNumerica = parseFloat(stock_actual);
    const minimoNumerico = parseFloat(stock_minimo);

    if (Number.isNaN(cantidadNumerica) || cantidadNumerica <= 0 || Number.isNaN(minimoNumerico) || minimoNumerico < 0) {
      return res.status(400).json({ mensaje: 'Ingrese cantidades y stock mínimo válidos.' });
    }

    const nombreNormalizado = nombre_producto.trim();
    const idUsuario = req.usuario?.id_usuario || req.usuario?.id || null;

    let productoExistente = await Producto.findOne({
      where: { nombre_producto: nombreNormalizado, unidad_base }
    });

    if (productoExistente) {
      productoExistente.stock_actual = parseFloat(productoExistente.stock_actual) + cantidadNumerica;
      productoExistente.stock_minimo = minimoNumerico;
      if (descripcion) {
        productoExistente.descripcion = descripcion;
      }
      await productoExistente.save();

      await Compra.create({
        id_producto: productoExistente.id_producto,
        id_usuario: idUsuario,
        cantidad_ingresada: cantidadNumerica,
        unidad_base,
        stock_minimo_aplicado: minimoNumerico,
        observacion: observacion || 'Ingreso / reposición de lote'
      });

      await registrarAuditoria({
        req,
        accion: 'SUMAR_STOCK_COMPRA',
        modulo: 'PRODUCTOS',
        detalle: `Se sumaron ${cantidadNumerica} ${unidad_base} al producto "${nombreNormalizado}". Stock actual: ${productoExistente.stock_actual} ${unidad_base}.`
      });

      return res.status(200).json({
        mensaje: `¡El producto ya existía! Se sumaron ${cantidadNumerica} ${unidad_base} al inventario actual.`,
        producto: productoExistente
      });
    }

    const nuevoProducto = await Producto.create({
      nombre_producto: nombreNormalizado,
      descripcion,
      stock_minimo: minimoNumerico,
      stock_actual: cantidadNumerica,
      unidad_base
    });

    await Compra.create({
      id_producto: nuevoProducto.id_producto,
      id_usuario: idUsuario,
      cantidad_ingresada: cantidadNumerica,
      unidad_base,
      stock_minimo_aplicado: minimoNumerico,
      observacion: observacion || 'Alta inicial de producto y compra de stock'
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR_PRODUCTO',
      modulo: 'PRODUCTOS',
      detalle: `Se registró el producto "${nombreNormalizado}" con ${cantidadNumerica} ${unidad_base} iniciales (mínimo: ${minimoNumerico} ${unidad_base}).`
    });

    return res.status(201).json({
      mensaje: '¡Producto registrado con éxito!',
      producto: nuevoProducto
    });
  } catch (error) {
    console.error('Error al crear/actualizar producto:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al gestionar el producto.' });
  }
};

// Elimina un producto del catálogo/inventario y registra el evento en auditoría
exports.eliminarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const prod = await Producto.findByPk(id);

    if (!prod) {
      return res.status(404).json({ mensaje: 'Producto no encontrado.' });
    }

    const infoProd = `"${prod.nombre_producto}" (${prod.stock_actual} ${prod.unidad_base})`;
    await prod.destroy();

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR_PRODUCTO',
      modulo: 'PRODUCTOS',
      detalle: `Se eliminó del catálogo el producto ${infoProd}.`
    });

    return res.status(200).json({ mensaje: '¡Producto eliminado con éxito!' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al eliminar el producto.' });
  }
};

// Devuelve el inventario actual ordenado alfabéticamente
exports.obtenerProductos = async (req, res) => {
  try {
    const productos = await Producto.findAll({
      order: [['nombre_producto', 'ASC']]
    });
    return res.status(200).json(productos);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Devuelve el historial de compras y un resumen agrupado por mes ("YYYY-MM")
exports.obtenerHistorialCompras = async (req, res) => {
  try {
    const compras = await Compra.findAll({
      include: [
        { model: Producto, attributes: ['nombre_producto', 'unidad_base', 'descripcion'] },
        { model: usuario, attributes: ['name', 'surname', 'rol'] }
      ],
      order: [['fecha_compra', 'DESC'], ['createdAt', 'DESC']]
    });

    const resumenMensualMap = {};

    for (const c of compras) {
      const fechaBase = new Date(c.fecha_compra || c.createdAt);
      const mesClave = `${fechaBase.getFullYear()}-${String(fechaBase.getMonth() + 1).padStart(2, '0')}`;

      if (!resumenMensualMap[mesClave]) {
        resumenMensualMap[mesClave] = {
          mes: mesClave,
          total_compras: 0,
          por_producto: {}
        };
      }

      resumenMensualMap[mesClave].total_compras += 1;

      const nombreProd = c.Producto?.nombre_producto || `Producto #${c.id_producto}`;
      const unidad = c.unidad_base || c.Producto?.unidad_base || '';
      const claveItem = `${nombreProd} (${unidad})`;

      if (!resumenMensualMap[mesClave].por_producto[claveItem]) {
        resumenMensualMap[mesClave].por_producto[claveItem] = {
          nombre_producto: nombreProd,
          unidad_base: unidad,
          cantidad_total: 0,
          operaciones: 0
        };
      }

      resumenMensualMap[mesClave].por_producto[claveItem].cantidad_total += parseFloat(c.cantidad_ingresada || 0);
      resumenMensualMap[mesClave].por_producto[claveItem].operaciones += 1;
    }

    const resumenMensual = Object.values(resumenMensualMap)
      .sort((a, b) => b.mes.localeCompare(a.mes))
      .map((item) => ({
        mes: item.mes,
        total_compras: item.total_compras,
        items: Object.values(item.por_producto)
      }));

    return res.status(200).json({
      compras,
      resumenMensual
    });
  } catch (error) {
    console.error('Error al obtener historial de compras:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al obtener compras.' });
  }
};