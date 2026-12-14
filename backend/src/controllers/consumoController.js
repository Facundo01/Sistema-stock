const sequelize = require('../config/db');
const consumo = require('../models/consumo');
const producto = require('../models/producto');
const usuario = require('../models/usuario');
const { descontarStockFIFO } = require('./productoController');
const { registrarAuditoria } = require('./auditoriaController');

// Registra consumo manual o merma/descarte descontando lotes por FIFO
const registrarConsumo = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id_producto, cantidad_consumida, unidad_consumo, motivo } = req.body;

    if (!id_producto || !cantidad_consumida || Number(cantidad_consumida) <= 0 || !motivo) {
      await t.rollback();
      return res.status(400).json({ mensaje: 'Producto, cantidad mayor a cero y motivo son obligatorios.' });
    }

    const prodBase = await producto.findByPk(id_producto, { transaction: t });
    if (!prodBase) {
      await t.rollback();
      return res.status(404).json({ mensaje: 'Producto no encontrado.' });
    }

    const unidadUsada = unidad_consumo || prodBase.unidad_base;
    const resFifo = await descontarStockFIFO({
      id_producto,
      cantidadSolicitada: cantidad_consumida,
      unidadSolicitada: unidadUsada,
      transaction: t,
    });

    const nuevoConsumo = await consumo.create(
      {
        id_producto,
        id_usuario: req.usuario.id_usuario,
        cantidad_consumida: resFifo.cantidadDescontadaBase,
        unidad_consumo: resFifo.producto.unidad_base,
        detalle_lotes_fifo: resFifo.detalleLotes,
        motivo,
      },
      { transaction: t }
    );

    await t.commit();

    await registrarAuditoria({
      req,
      categoria: 'INVENTARIO_FIFO',
      accion: motivo.toUpperCase().includes('MERMA') ? 'REGISTRAR_MERMA_FIFO' : 'REGISTRAR_CONSUMO_FIFO',
      modulo: 'COCINA',
      detalle: `Descontó ${resFifo.cantidadDescontadaBase} ${resFifo.producto.unidad_base} de "${resFifo.producto.nombre_producto}" (${motivo}) | Lotes: ${resFifo.detalleLotes}`,
    });

    res.status(201).json({
      mensaje: `Salida registrada por FIFO (${resFifo.detalleLotes}).`,
      consumo: nuevoConsumo,
      stock_restante: resFifo.producto.stock_actual,
    });
  } catch (error) {
    await t.rollback();
    console.error('Error al registrar consumo:', error);
    res.status(400).json({ mensaje: error.message || 'Error al registrar el consumo.' });
  }
};

// Lista consumos y calcula resumen diario y mensual separando cocina vs. mermas
const obtenerConsumos = async (req, res) => {
  try {
    const consumos = await consumo.findAll({
      include: [
        { model: producto, attributes: ['nombre_producto', 'unidad_base', 'categoria'] },
        { model: usuario, attributes: ['name', 'surname', 'rol'] },
      ],
      order: [['fecha_consumo', 'DESC']],
    });

    const diarioMap = {};
    const mensualMap = {};

    consumos.forEach((c) => {
      const fechaObj = new Date(c.fecha_consumo);
      const dia = fechaObj.toISOString().slice(0, 10);
      const mes = dia.slice(0, 7);
      const esMerma = (c.motivo || '').toUpperCase().includes('MERMA');
      const cant = Number(c.cantidad_consumida || 0);

      if (!diarioMap[dia]) {
        diarioMap[dia] = { fecha: dia, operaciones: 0, total_cocina: 0, total_merma: 0 };
      }
      diarioMap[dia].operaciones += 1;
      if (esMerma) diarioMap[dia].total_merma += cant;
      else diarioMap[dia].total_cocina += cant;

      if (!mensualMap[mes]) {
        mensualMap[mes] = { mes, operaciones: 0, total_cocina: 0, total_merma: 0 };
      }
      mensualMap[mes].operaciones += 1;
      if (esMerma) mensualMap[mes].total_merma += cant;
      else mensualMap[mes].total_cocina += cant;
    });

    res.json({
      consumos,
      resumenDiario: Object.values(diarioMap),
      resumenMensual: Object.values(mensualMap),
    });
  } catch (error) {
    console.error('Error al obtener consumos:', error);
    res.status(500).json({ mensaje: 'Error al consultar los consumos.' });
  }
};

module.exports = {
  registrarConsumo,
  obtenerConsumos,
};