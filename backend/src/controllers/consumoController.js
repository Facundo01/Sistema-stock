const Consumo = require('../models/consumo');
const Producto = require('../models/producto');
const { Op } = require('sequelize');            //cambio de chuchy
const usuario = require('../models/usuario');    //cambio de chuchy

// Registrar consumo o merma (descuento de stock)
exports.registrarConsumo = async (req, res) => {
  try {
    // Extraer de forma segura el ID del usuario del token
    const idusuario = req.usuario?.id_usuario || req.usuario?.id;

    if (!idusuario) {
      return res.status(401).json({ mensaje: 'Acceso denegado: Token inválido o sin ID de usuario.' });
    }

    const { id_producto, cantidad_consumida, unidad_consumo, motivo } = req.body;

    if (!id_producto || !cantidad_consumida || !unidad_consumo || !motivo) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios para registrar la operación.' });
    }

    // Buscar el producto en la base de datos
    const producto = await Producto.findByPk(id_producto);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado en el inventario.' });
    }

    const cantidadARestar = parseFloat(cantidad_consumida);
    const stockActual = parseFloat(producto.stock_actual);

    if (stockActual < cantidadARestar) {
      return res.status(400).json({ mensaje: `Stock insuficiente. Stock actual disponible: ${stockActual} ${producto.unidad_base}` });
    }
    
    // Resumen de manejo de recursos / consumos por intervalo de fechas


    // Descontar el stock
    const nuevoStock = stockActual - cantidadARestar;
    producto.stock_actual = nuevoStock;
    await producto.save();

    // Registrar el movimiento en la tabla de consumos/mermas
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

exports.resumenConsumosPorFecha = async (req, res) => {
  try {
    const { desde, hasta } = req.query;

    if (!desde || !hasta) {
      return res.status(400).json({
        mensaje: 'Debes enviar las fechas "desde" y "hasta" en formato YYYY-MM-DD.'
      });
    }

    const fechaInicio = new Date(`${desde}T00:00:00.000`);
    const fechaFin = new Date(`${hasta}T23:59:59.999`);

    if (fechaInicio > fechaFin) {
      return res.status(400).json({
        mensaje: 'La fecha "desde" no puede ser mayor que "hasta".'
      });
    }

    const consumos = await Consumo.findAll({
      where: {
        fecha_consumo: {
          [Op.between]: [fechaInicio, fechaFin]
        }
      },
      include: [
        { model: Producto },
        { model: usuario, attributes: ['id_usuario'] }
      ],
      order: [['fecha_consumo', 'DESC'], ['id_consumo', 'DESC']]
    });

    const totalConsumido = consumos.reduce(
      (acc, item) => acc + Number(item.cantidad_consumida || 0),
      0
    );

    const totalConsumoDirecto = consumos
      .filter((item) => Boolean(item.consumo_directo))
      .reduce((acc, item) => acc + Number(item.cantidad_consumida || 0), 0);

    const totalNoDirectoOMerma = consumos
      .filter((item) => !Boolean(item.consumo_directo))
      .reduce((acc, item) => acc + Number(item.cantidad_consumida || 0), 0);

    const porProductoMap = consumos.reduce((acc, item) => {
      const idProd = item.id_producto;
      if (!acc[idProd]) {
        acc[idProd] = {
          id_producto: idProd,
          nombre_producto: item.Producto?.nombre || item.producto?.nombre || `Producto #${idProd}`,
          movimientos: 0,
          total_consumido: 0
        };
      }
      acc[idProd].movimientos += 1;
      acc[idProd].total_consumido += Number(item.cantidad_consumida || 0);
      return acc;
    }, {});

    return res.json({
      rango: { desde, hasta },
      total_movimientos: consumos.length,
      total_consumido: totalConsumido,
      total_consumo_directo: totalConsumoDirecto,
      total_no_directo_o_merma: totalNoDirectoOMerma,
      resumen_por_producto: Object.values(porProductoMap),
      consumos
    });
  } catch (error) {
    console.error('Error en resumenConsumosPorFecha:', error);
    return res.status(500).json({
      mensaje: 'Error al generar el resumen de manejo de recursos por fecha.'
    });
  }
};

// Obtener listado de consumos
exports.obtenerConsumos = async (req, res) => {
  try {
    const consumos = await Consumo.findAll({
      include: [
        { model: Producto, attributes: ['nombre_producto', 'unidad_base'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(consumos);
  } catch (error) {
    console.error('Error al obtener consumos:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};