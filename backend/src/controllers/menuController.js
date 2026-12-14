/**
 * Controlador para la gestión de menús clínicos y dietas asignadas a pacientes.
 * Permite registrar nuevos menús, consultar el listado junto a los datos del paciente y eliminar registros.
 *
 * @module controllers/menuController
 */

const Menu = require('../models/menu');
const Paciente = require('../models/paciente');

/**
 * Registra un menú clínico y su descripción de dieta, asociándolo de forma opcional
 * a un paciente mediante `id_paciente`.
 *
 * @async
 * @function registrarMenu
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.body - Datos del menú a registrar.
 * @param {number|string|null} [req.body.id_paciente] - ID del paciente asociado (opcional; se guarda como `null` si no se envía).
 * @param {string} req.body.nombre_menu - Nombre o título del menú clínico.
 * @param {string} req.body.descripcion_dieta - Especificación o descripción de la dieta.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con el menú creado (HTTP 201) o error (HTTP 400 / 500).
 */
exports.registrarMenu = async (req, res) => {
  try {
    const { id_paciente, nombre_menu, descripcion_dieta } = req.body;

    // Validar que los campos obligatorios del menú estén presentes
    if (!nombre_menu || !descripcion_dieta) {
      return res.status(400).json({ mensaje: 'El nombre del menú y la descripción de la dieta son obligatorios.' });
    }

    // Guardar el menú en la base de datos; si no viene id_paciente, queda en null
    const nuevoMenu = await Menu.create({
      id_paciente: id_paciente || null,
      nombre_menu,
      descripcion_dieta
    });

    return res.status(201).json({
      mensaje: '¡Menú clínico asignado con éxito!',
      menu: nuevoMenu
    });
  } catch (error) {
    console.error('Error al registrar menú:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al registrar el menú.' });
  }
};

/**
 * Obtiene todos los menús registrados ordenados del más reciente al más antiguo,
 * incluyendo los datos clínicos y de ubicación del paciente asociado.
 *
 * @async
 * @function obtenerMenus
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con el listado de menús (HTTP 200) o error (HTTP 500).
 */
exports.obtenerMenus = async (req, res) => {
  try {
    // Consultar todos los menús incluyendo datos básicos del paciente relacionado
    const menus = await Menu.findAll({
      include: [
        { 
          model: Paciente, 
          attributes: ['nombre', 'apellido', 'habitacion', 'cama', 'patologia'] 
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(menus);
  } catch (error) {
    console.error('Error al obtener menús:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

/**
 * Elimina un menú existente según el `id` recibido en los parámetros de la ruta.
 *
 * @async
 * @function eliminarMenu
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.params - Parámetros de ruta.
 * @param {number|string} req.params.id - Identificador del menú a eliminar.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON confirmando la eliminación (HTTP 200) o error (HTTP 404 / 500).
 */
exports.eliminarMenu = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar el menú por clave primaria antes de intentar eliminarlo
    const menu = await Menu.findByPk(id);

    if (!menu) {
      return res.status(404).json({ mensaje: 'Menú no encontrado.' });
    }

    // Eliminar el registro de la base de datos
    await menu.destroy();
    return res.status(200).json({ mensaje: '¡Menú eliminado con éxito!' });
  } catch (error) {
    console.error('Error al eliminar menú:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};