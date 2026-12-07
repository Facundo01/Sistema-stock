const { Op } = require('sequelize');
const lote = require('../models/lote');
const producto = require('../models/producto');

const getHistorialCompras = async (req, res) => {
  try {
    const { desde, hasta } = req.query;
    let where = {};
    if (desde || hasta) {
      where.fecha_adquisicion = {};
      if (desde) where.fecha_adquisicion[Op.gte] = new Date(desde);
      if (hasta) {
        let fin = new Date(hasta);
        fin.setHours(23, 59, 59, 999);
        where.fecha_adquisicion[Op.lte] = fin;
      }
    }
    const compras = await lote.findAll({
      where,
      include: { model: producto, attributes: ['nombre_producto', 'unidad_base'] },
      order: [['fecha_adquisicion', 'DESC']]
    });
    res.json(compras);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al traer historial', error: error.message });
  }
};

module.exports = { getHistorialCompras };