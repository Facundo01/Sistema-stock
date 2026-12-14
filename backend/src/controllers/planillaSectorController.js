/**
 * Controlador para gestionar la asignación de raciones solicitadas por sector dentro de una planilla.
 * Permite consultar las solicitudes por sector y registrar nuevas asignaciones.
 *
 * @module controllers/planillaSectorController
 */

const planillaSector = require('../models/planillaSector');
const planillaRacion = require('../models/planillaRacion');
const sector = require('../models/sector');

/**
 * Obtiene todas las solicitudes de raciones por sector en las planillas,
 * incluyendo la fecha y tipo de comida de la planilla y el nombre del sector.
 *
 * @async
 * @function obtenerPlanillaSectores
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con el listado de asignaciones en JSON (HTTP 200) o error (HTTP 500).
 */
const obtenerPlanillaSectores = async (req, res) => {
  try {
    // Consultar solicitudes incluyendo datos básicos de la planilla y nombre del sector
    const lista = await planillaSector.findAll({
      include: [
        { model: planillaRacion, attributes: ['fecha_creacion', 'tipo_comida'] },
        { model: sector, attributes: ['nombre_sector'] }
      ]
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener los sectores de la planilla', error: error.message });
  }
};

/**
 * Registra la cantidad de raciones solicitadas para un sector en una planilla existente,
 * validando previamente que existan tanto la planilla como el sector indicados.
 *
 * @async
 * @function crearPlanillaSector
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} req.body - Datos de la asignación a registrar.
 * @param {number|string} req.body.id_planilla - ID de la planilla de raciones.
 * @param {number|string} req.body.id_sector - ID del sector solicitante.
 * @param {number} req.body.raciones_solicitadas - Cantidad de raciones asignadas o solicitadas para el sector.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<void>} Responde con el registro creado (HTTP 201) o error (HTTP 404 / 400).
 */
const crearPlanillaSector = async (req, res) => {
  try {
    const { id_planilla, id_sector, raciones_solicitadas } = req.body;

    // Verificar que la planilla exista antes de registrar la solicitud
    const planillaExiste = await planillaRacion.findByPk(id_planilla);
    if (!planillaExiste) return res.status(404).json({ mensaje: 'La planilla no existe' });

    // Verificar que el sector exista antes de registrar la solicitud
    const sectorExiste = await sector.findByPk(id_sector);
    if (!sectorExiste) return res.status(404).json({ mensaje: 'El sector no existe' });

    // Crear el registro que vincula la planilla, el sector y las raciones solicitadas
    const nuevoDetalle = await planillaSector.create({
      id_planilla,
      id_sector,
      raciones_solicitadas
    });

    res.status(201).json(nuevoDetalle);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al asociar el sector a la planilla', error: error.message });
  }
};

module.exports = {
  obtenerPlanillaSectores,
  crearPlanillaSector
};