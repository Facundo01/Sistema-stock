const sector = require('../models/sector');

// Obtener todos los sectores
const obtenerSectores = async (req, res) => {
  try {
    // Consultar el listado completo de sectores registrados
    const listaSectores = await sector.findAll();
    res.json(listaSectores);
  } catch (error) {
    // Responder con error interno si falla la consulta a la base de datos
    res.status(500).json({ mensaje: 'Error al obtener los sectores', error: error.message });
  }
};

// Crear un nuevo sector
const crearSector = async (req, res) => {
  try {
    // Extraer el nombre del sector desde el cuerpo de la petición
    const { nombre_sector } = req.body;

    // Crear y devolver el nuevo registro en la base de datos
    const nuevoSector = await sector.create({ nombre_sector });
    res.status(201).json(nuevoSector);
  } catch (error) {
    // Responder con error de solicitud si los datos son inválidos o fallan validaciones
    res.status(400).json({ mensaje: 'Error al crear el sector', error: error.message });
  }
};

module.exports = {
  obtenerSectores,
  crearSector
};