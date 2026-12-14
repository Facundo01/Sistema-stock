const express = require('express');
const router = express.Router();
const { obtenerMenuIngredientes, crearMenuIngrediente } = require('../controllers/menuIngredienteController');

// Listar ingredientes y cantidades asignadas a los menús
router.get('/', obtenerMenuIngredientes);

// Agregar un ingrediente con su cantidad y unidad de medida a un menú
router.post('/', crearMenuIngrediente);

module.exports = router;