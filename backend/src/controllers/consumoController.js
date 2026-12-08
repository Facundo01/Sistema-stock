const Consumo = require('../models/consumo');
const Producto = require('../models/producto');
const usuario = require('../models/usuario');

// Registra un consumo o merma/descarte, valida stock disponible y descuenta del inventario.
exports.registrarConsumo = async (req, res) => {
  try {
    const idusuario = req.usuario?.id_usuario || req.usuario?.id;
    if (!idusuario) {
      return res.status(401).json({ mensaje: 'Acceso denegado: Token inválido o sin ID de usuario.' });
    }

    const { id_producto, cantidad_consumida, unidad_consumo, motivo } = req.body;
    if (!id_producto || !cantidad_consumida || !unidad_consumo || !motivo) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios para registrar la operación.' });
    }

    const producto = await Producto.findByPk(id_producto);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado en el inventario.' });
    }

    const cantidadARestar = parseFloat(cantidad_consumida);
    const stockActual = parseFloat(producto.stock_actual);

    if (Number.isNaN(cantidadARestar) || cantidadARestar <= 0) {
      return res.status(400).json({ mensaje: 'La cantidad debe ser mayor a cero.' });
    }

    if (stockActual < cantidadARestar) {
      return res.status(400).json({
        mensaje: `Stock insuficiente. Stock actual disponible: ${stockActual} ${producto.unidad_base}`
      });
    }

    const nuevoStock = stockActual - cantidadARestar;
    producto.stock_actual = nuevoStock;
    await producto.save();

    const nuevoConsumo = await Consumo.create({
      id_producto,
      id_usuario: idusuario,
      cantidad_consumida: cantidadARestar,
      unidad_consumo,
      motivo
    });

    return res.status(201).json({
      mensaje: `¡Operación registrada con éxito! Nuevo stock de ${producto.nombre_producto}: ${nuevoStock} ${producto.unidad_base}`,
      consumo: nuevoConsumo
    });
  } catch (error) {
    console.error('Error al registrar consumo o merma:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al procesar la operación.' });
  }
};

// Devuelve el historial de consumos/mermas junto con resúmenes agrupados por DÍA ("YYYY-MM-DD")
// y por MES ("YYYY-MM"), diferenciando consumo de cocina de merma/descarte.
exports.obtenerConsumos = async (req, res) => {
  try {
    const consumos = await Consumo.findAll({
      include: [
        { model: Producto, attributes: ['nombre_producto', 'unidad_base'] },
        { model: usuario, attributes: ['name', 'surname', 'rol'] }
      ],
      order: [['fecha_consumo', 'DESC'], ['createdAt', 'DESC']]
    });

    const resumenDiarioMap = {};
    const resumenMensualMap = {};

    for (const item of consumos) {
      const fecha = new Date(item.fecha_consumo || item.createdAt);
      const anio = fecha.getFullYear();
      const mesStr = String(fecha.getMonth() + 1).padStart(2, '0');
      const diaStr = String(fecha.getDate()).padStart(2, '0');

      const claveDia = `${anio}-${mesStr}-${diaStr}`;
      const claveMes = `${anio}-${mesStr}`;

      const esMerma = String(item.motivo || '').toUpperCase().includes('MERMA');
      const nombreProd = item.Producto?.nombre_producto || `Producto #${item.id_producto}`;
      const unidad = item.unidad_consumo || item.Producto?.unidad_base || '';
      const cantidad = parseFloat(item.cantidad_consumida || 0);

      // Acumulador diario
      if (!resumenDiarioMap[claveDia]) {
        resumenDiarioMap[claveDia] = {
          fecha: claveDia,
          total_operaciones: 0,
          total_consumo: 0,
          total_merma: 0,
          detalle: {}
        };
      }
      resumenDiarioMap[claveDia].total_operaciones += 1;
      if (esMerma) {
        resumenDiarioMap[claveDia].total_merma += cantidad;
      } else {
        resumenDiarioMap[claveDia].total_consumo += cantidad;
      }

      const keyDetDia = `${nombreProd} (${unidad})-${esMerma ? 'MERMA' : 'CONSUMO'}`;
      if (!resumenDiarioMap[claveDia].detalle[keyDetDia]) {
        resumenDiarioMap[claveDia].detalle[keyDetDia] = {
          nombre_producto: nombreProd,
          unidad_base: unidad,
          tipo: esMerma ? 'Merma / Descarte' : 'Consumo Cocina',
          cantidad_total: 0
        };
      }
      resumenDiarioMap[claveDia].detalle[keyDetDia].cantidad_total += cantidad;

      // Acumulador mensual
      if (!resumenMensualMap[claveMes]) {
        resumenMensualMap[claveMes] = {
          mes: claveMes,
          total_operaciones: 0,
          total_consumo: 0,
          total_merma: 0,
          detalle: {}
        };
      }
      resumenMensualMap[claveMes].total_operaciones += 1;
      if (esMerma) {
        resumenMensualMap[claveMes].total_merma += cantidad;
      } else {
        resumenMensualMap[claveMes].total_consumo += cantidad;
      }

      const keyDetMes = `${nombreProd} (${unidad})-${esMerma ? 'MERMA' : 'CONSUMO'}`;
      if (!resumenMensualMap[claveMes].detalle[keyDetMes]) {
        resumenMensualMap[claveMes].detalle[keyDetMes] = {
          nombre_producto: nombreProd,
          unidad_base: unidad,
          tipo: esMerma ? 'Merma / Descarte' : 'Consumo Cocina',
          cantidad_total: 0
        };
      }
      resumenMensualMap[claveMes].detalle[keyDetMes].cantidad_total += cantidad;
    }

    const resumenDiario = Object.values(resumenDiarioMap)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .map((d) => ({
        fecha: d.fecha,
        total_operaciones: d.total_operaciones,
        total_consumo: d.total_consumo,
        total_merma: d.total_merma,
        items: Object.values(d.detalle)
      }));

    const resumenMensual = Object.values(resumenMensualMap)
      .sort((a, b) => b.mes.localeCompare(a.mes))
      .map((m) => ({
        mes: m.mes,
        total_operaciones: m.total_operaciones,
        total_consumo: m.total_consumo,
        total_merma: m.total_merma,
        items: Object.values(m.detalle)
      }));

    return res.status(200).json({
      consumos,
      resumenDiario,
      resumenMensual
    });
  } catch (error) {
    console.error('Error al obtener consumos:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};