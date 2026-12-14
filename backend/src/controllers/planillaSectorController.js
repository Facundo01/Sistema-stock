// Controlador para gestionar la asignación de raciones solicitadas por sector dentro de una planilla.
// Permite consultar las solicitudes por sector y registrar nuevas asignaciones.

const planillaSector = require('../models/planillaSector');
const planillaRacion = require('../models/planillaRacion');
const sector = require('../models/sector');

// Obtiene todas las solicitudes de raciones por sector en las planillas,
// incluyendo la fecha y tipo de comida de la planilla y el nombre del sector.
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

// Registra la cantidad de raciones solicitadas para un sector en una planilla existente,
// validando previamente que existan tanto la planilla como el sector indicados.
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