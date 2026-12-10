const lote = require('../models/lote');
const producto = require('../models/producto');
const { Op } = require('sequelize');        // cambio de chuchy

// Obtener todos los lotes (incluyendo la información del producto asociado)
const obtenerLotes = async (req, res) => {
  try {
    const listaLotes = await lote.findAll({
      include: {
        model: producto,
        attributes: ['nombre_producto', 'unidad_base']
      }
    });
    res.json(listaLotes);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener los lotes de stock', error: error.message });
  }
};

// Crear un nuevo lote
const crearLote = async (req, res) => {
  try {
    const { id_producto, numero_lote, fecha_adquisicion, fecha_vencimiento, cantidad_inicial, cantidad_actual } = req.body;
    
    // Verificar si el producto existe
    const productoExiste = await producto.findByPk(id_producto);
    if (!productoExiste) {
      return res.status(404).json({ mensaje: 'El producto especificado no existe' });
    }

    const nuevoLote = await lote.create({
      id_producto,
      numero_lote,
      fecha_adquisicion,
      fecha_vencimiento,
      cantidad_inicial,
      cantidad_actual: cantidad_actual !== undefined ? cantidad_actual : cantidad_inicial
    });

    res.status(201).json(nuevoLote);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al crear el lote de stock', error: error.message });
  }
};


          //cambio de chuchy
// Resumen de compras / ingresos de lotes por intervalo de fechas
const resumenComprasPorFecha = async (req, res) => {
  try {
    const { desde, hasta } = req.query;

    if (!desde || !hasta) {
      return res.status(400).json({
        mensaje: 'Debes enviar las fechas "desde" y "hasta" en formato YYYY-MM-DD.'
      });
    }

    if (desde > hasta) {
      return res.status(400).json({
        mensaje: 'La fecha "desde" no puede ser mayor que "hasta".'
      });
    }

    const lotes = await lote.findAll({
      where: {
        fecha_adquisicion: {
          [Op.between]: [desde, hasta]
        }
      },
      include: [{ model: producto }],
      order: [['fecha_adquisicion', 'DESC'], ['id_lote', 'DESC']]
    });

    const totalCantidadInicial = lotes.reduce(
      (acc, item) => acc + Number(item.cantidad_inicial || 0),
      0
    );

    const totalCantidadActual = lotes.reduce(
      (acc, item) => acc + Number(item.cantidad_actual || 0),
      0
    );

    const porProductoMap = lotes.reduce((acc, item) => {
      const idProd = item.id_producto;
      if (!acc[idProd]) {
        acc[idProd] = {
          id_producto: idProd,
          nombre_producto: item.producto?.nombre_producto || item.Producto?.nombre_producto || item.producto?.dataValues?.nombre_producto || `Producto #${idProd}`,
          cantidad_lotes: 0,
          total_inicial: 0,
          total_actual: 0
        };
      }
      acc[idProd].cantidad_lotes += 1;
      acc[idProd].total_inicial += Number(item.cantidad_inicial || 0);
      acc[idProd].total_actual += Number(item.cantidad_actual || 0);
      return acc;
    }, {});

    return res.json({
      rango: { desde, hasta },
      total_lotes: lotes.length,
      total_cantidad_inicial: totalCantidadInicial,
      total_cantidad_actual: totalCantidadActual,
      resumen_por_producto: Object.values(porProductoMap),
      lotes
    });
  } catch (error) {
    console.error('Error en resumenComprasPorFecha:', error);
    return res.status(500).json({
      mensaje: 'Error al generar el resumen de compras por fecha.'
    });
  }

};
module.exports = {
  obtenerLotes,
  crearLote,
  resumenComprasPorFecha
};