// Controlador para gestionar la relación entre planillas de raciones y menús.
// Permite listar los menús asignados a cada planilla y registrar nuevas asociaciones con su cantidad de raciones.

const detallePlanillaMenu = require('../models/detallePlanillaMenu');
const planillaRacion = require('../models/planillaRacion');
const menu = require('../models/menu');

// Obtiene todos los registros de detalle que vinculan planillas de raciones con menús,
// incluyendo los datos básicos de la planilla y del menú asociado.
const obtenerDetalles = async (req, res) => {
  try {
    // Consultar todos los detalles incluyendo fecha/comida de la planilla y datos del menú
    const lista = await detallePlanillaMenu.findAll({
      include: [
        { model: planillaRacion, attributes: ['fecha_creacion', 'tipo_comida'] },
        { model: menu, attributes: ['nombre_menu', 'descripcion_dieta'] }
      ]
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener los detalles de menú de la planilla', error: error.message });
  }
};

// Asocia un menú con una cantidad específica de raciones a una planilla existente,
// validando previamente que tanto la planilla como el menú existan en la base de datos.
const crearDetalle = async (req, res) => {
  try {
    const { id_planilla, id_menu, cantidad_raciones } = req.body;

    // Verificar que la planilla exista antes de crear la asociación
    const planillaExiste = await planillaRacion.findByPk(id_planilla);
    if (!planillaExiste) return res.status(404).json({ mensaje: 'La planilla no existe' });

    // Verificar que el menú exista antes de crear la asociación
    const menuExiste = await menu.findByPk(id_menu);
    if (!menuExiste) return res.status(404).json({ mensaje: 'El menú no existe' });

    // Crear el registro de detalle vinculando planilla, menú y cantidad de raciones
    const nuevoDetalle = await detallePlanillaMenu.create({
      id_planilla,
      id_menu,
      cantidad_raciones
    });

    res.status(201).json(nuevoDetalle);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al asociar el menú a la planilla', error: error.message });
  }
};

module.exports = {
  obtenerDetalles,
  crearDetalle
};