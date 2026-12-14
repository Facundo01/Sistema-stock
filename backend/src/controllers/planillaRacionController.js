// Controlador para la gestión de planillas de raciones.
// Permite listar las planillas junto al usuario responsable y crear nuevas planillas de raciones.

const planillaRacion = require('../models/planillaRacion');
const usuario = require('../models/usuario'); // <--- Corrección aquí

// Obtiene todas las planillas de raciones registradas e incluye
// el nombre, apellido y rol del usuario asociado.
const obtenerPlanillasRaciones = async (req, res) => {
  try {
    // Consultar planillas incorporando datos básicos del usuario responsable
    const lista = await planillaRacion.findAll({
      include: {
        model: usuario,
        attributes: ['name', 'surname', 'rol']
      }
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener las planillas de raciones', error: error.message });
  }
};

// Crea una nueva planilla de raciones luego de verificar que el usuario
// indicado en `id_usuario` exista en la base de datos.
const crearPlanillaRacion = async (req, res) => {
  try {
    const { id_usuario, fecha_creacion, tipo_comida } = req.body;

    // Verificar que el usuario exista antes de registrar la planilla
    const usuarioExiste = await usuario.findByPk(id_usuario);
    if (!usuarioExiste) return res.status(404).json({ mensaje: 'El usuario no existe' });

    // Crear y persistir la nueva planilla de raciones
    const nuevaPlanilla = await planillaRacion.create({
      id_usuario,
      fecha_creacion,
      tipo_comida
    });

    res.status(201).json(nuevaPlanilla);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al crear la planilla de raciones', error: error.message });
  }
};

module.exports = {
  obtenerPlanillasRaciones,
  crearPlanillaRacion
};