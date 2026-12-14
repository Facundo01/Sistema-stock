/**
 * Controlador para gestionar la relación entre menús e ingredientes (productos).
 * Permite consultar los ingredientes asignados a los menús y vincular nuevos ingredientes con su cantidad y unidad.
 *
 * @module controllers/menuIngredienteController
 */

const menuIngrediente = require('../models/menuIngrediente');
const menu = require('../models/menu');
const producto = require('../models/producto');

/**
 * Obtiene todos los registros que vinculan menús con ingredientes,
 * incluyendo el nombre del menú y los datos básicos del producto asociado.
 *
 * @async
 * @function obtenerMenuIngredientes
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con la lista de relaciones en JSON (HTTP 200) o error (HTTP 500).
 */
const obtenerMenuIngredientes = async (req, res) => {
  try {
    // Consultar asociaciones incluyendo el nombre del menú y nombre/unidad base del producto
    const lista = await menuIngrediente.findAll({
      include: [
        { model: menu, attributes: ['nombre_menu'] },
        { model: producto, attributes: ['nombre_producto', 'unidad_base'] }
      ]
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener los ingredientes del menú', error: error.message });
  }
};

/**
 * Asocia un producto como ingrediente de un menú indicando cantidad y unidad de medida,
 * verificando previamente que existan tanto el menú como el producto.
 *
 * @async
 * @function crearMenuIngrediente
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.body - Datos del ingrediente a asociar al menú.
 * @param {number|string} req.body.id_menu - ID del menú destino.
 * @param {number|string} req.body.id_producto - ID del producto utilizado como ingrediente.
 * @param {number} req.body.cantidad_ingrediente - Cantidad del ingrediente requerida por el menú.
 * @param {string} req.body.unidad_medida - Unidad de medida utilizada para la cantidad del ingrediente.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con el registro creado (HTTP 201) o error (HTTP 404 / 400).
 */
const crearMenuIngrediente = async (req, res) => {
  try {
    const { id_menu, id_producto, cantidad_ingrediente, unidad_medida } = req.body;

    // Verificar que el menú exista antes de crear la relación
    const menuExiste = await menu.findByPk(id_menu);
    if (!menuExiste) return res.status(404).json({ mensaje: 'El menú no existe' });

    // Verificar que el producto exista antes de crear la relación
    const productoExiste = await producto.findByPk(id_producto);
    if (!productoExiste) return res.status(404).json({ mensaje: 'El producto no existe' });

    // Guardar la asociación entre menú y producto en la tabla intermedia
    const nuevoDetalle = await menuIngrediente.create({
      id_menu,
      id_producto,
      cantidad_ingrediente,
      unidad_medida
    });

    res.status(201).json(nuevoDetalle);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al asociar el ingrediente al menú', error: error.message });
  }
};

module.exports = {
  obtenerMenuIngredientes,
  crearMenuIngrediente
};