/**
 * Controlador para la gestión de lotes de inventario.
 * Permite consultar los lotes existentes junto a su producto asociado y registrar nuevos lotes.
 *
 * @module controllers/loteController
 */

const lote = require('../models/lote');
const producto = require('../models/producto');

/**
 * Obtiene todos los lotes registrados en el inventario e incluye el nombre
 * y la unidad base del producto asociado.
 *
 * @async
 * @function obtenerLotes
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con el listado de lotes en JSON (HTTP 200) o error (HTTP 500).
 */

const obtenerLotes = async (req, res) => {
  try {
    // Consultar lotes incorporando datos básicos del producto relacionado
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

/**
 * Crea un nuevo lote para un producto existente, tomando `cantidad_inicial` como
 * `cantidad_actual` por defecto si no se envía explícitamente `cantidad_actual`.
 *
 * @async
 * @function crearLote
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.body - Datos del nuevo lote a registrar.
 * @param {number|string} req.body.id_producto - ID del producto al que pertenece el lote.
 * @param {string} req.body.numero_lote - Identificador o código del lote.
 * @param {string|Date} req.body.fecha_adquisicion - Fecha de ingreso o compra del lote.
 * @param {string|Date} req.body.fecha_vencimiento - Fecha de caducidad del lote.
 * @param {number} req.body.cantidad_inicial - Cantidad inicial ingresada en el lote.
 * @param {number} [req.body.cantidad_actual] - Cantidad disponible actual; si no se especifica, iguala a `cantidad_inicial`.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con el lote creado (HTTP 201) o error (HTTP 404 / 400).
 */

const crearLote = async (req, res) => {
  try {
    const { id_producto, numero_lote, fecha_adquisicion, fecha_vencimiento, cantidad_inicial, cantidad_actual } = req.body;
    
    // Verificar si el producto existe antes de dar de alta el lote
    const productoExiste = await producto.findByPk(id_producto);
    if (!productoExiste) {
      return res.status(404).json({ mensaje: 'El producto especificado no existe' });
    }

    // Si no se informa `cantidad_actual`, inicializa el stock disponible con `cantidad_inicial`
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

module.exports = {
  obtenerLotes,
  crearLote
};