/**
 * Controlador para la gestión de pacientes internados o en seguimiento nutricional.
 * Permite registrar pacientes con valores por defecto, listar registros y dar de baja/eliminar fichas.
 *
 * @module controllers/pacienteController
 */

const Paciente = require('../models/paciente');

/**
 * Registra un nuevo paciente aplicando valores predeterminados para los campos opcionales
 * y marcándolo inicialmente como activo.
 *
 * @async
 * @function registrarPaciente
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.body - Datos del paciente a registrar.
 * @param {string} req.body.nombre - Nombre del paciente (obligatorio).
 * @param {string} req.body.apellido - Apellido del paciente (obligatorio).
 * @param {string|number|null} [req.body.dni] - Documento nacional de identidad del paciente.
 * @param {string} [req.body.patologia] - Patología o diagnóstico; por defecto `'Ninguna / General'`.
 * @param {string} [req.body.observaciones] - Observaciones clínicas o generales; por defecto `''`.
 * @param {string} [req.body.habitacion] - Habitación asignada; por defecto `'N/A'`.
 * @param {string} [req.body.cama] - Cama asignada; por defecto `'N/A'`.
 * @param {string} [req.body.acompanante] - Acompañante del paciente; por defecto `'Ninguno'`.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con el paciente creado (HTTP 201) o error (HTTP 400 / 500).
 */
exports.registrarPaciente = async (req, res) => {
  try {
    const { nombre, apellido, dni, patologia, observaciones, habitacion, cama, acompanante } = req.body;

    // Validar los campos mínimos requeridos para dar de alta al paciente
    if (!nombre || !apellido) {
      return res.status(400).json({ mensaje: 'El nombre y el apellido del paciente son obligatorios.' });
    }

    // Completar campos opcionales con valores por defecto y activar el registro
    const nuevoPaciente = await Paciente.create({
      nombre,
      apellido,
      dni: dni || null,
      patologia: patologia || 'Ninguna / General',
      observaciones: observaciones || '',
      habitacion: habitacion || 'N/A',
      cama: cama || 'N/A',
      acompanante: acompanante || 'Ninguno',
      activo: true
    });

    return res.status(201).json({
      mensaje: '¡Paciente registrado con éxito!',
      paciente: nuevoPaciente
    });
  } catch (error) {
    console.error('Error al registrar paciente:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al registrar el paciente.' });
  }
};

/**
 * Obtiene el listado de pacientes ordenados por fecha de creación descendente.
 *
 * @async
 * @function obtenerPacientes
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con el arreglo de pacientes (HTTP 200) o error (HTTP 500).
 */
exports.obtenerPacientes = async (req, res) => {
  try {
    // Consultar pacientes ordenados del más reciente al más antiguo
    const pacientes = await Paciente.findAll({
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(pacientes);
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

/**
 * Elimina de la base de datos el registro de un paciente identificado por `id` en los parámetros de ruta.
 *
 * @async
 * @function eliminarPaciente
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.params - Parámetros de ruta.
 * @param {number|string} req.params.id - Identificador del paciente a eliminar.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON confirmando la baja/eliminación (HTTP 200) o error (HTTP 404 / 500).
 */
exports.eliminarPaciente = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar el paciente por clave primaria antes de eliminarlo
    const paciente = await Paciente.findByPk(id);

    if (!paciente) {
      return res.status(404).json({ mensaje: 'Paciente no encontrado.' });
    }

    // Eliminar el registro del paciente de la base de datos
    await paciente.destroy();
    return res.status(200).json({ mensaje: '¡Paciente dado de alta / eliminado con éxito!' });
  } catch (error) {
    console.error('Error al eliminar paciente:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};