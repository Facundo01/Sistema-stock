const express = require('express');
const router = express.Router();
const { obtenerDetalles, crearDetalle } = require('../controllers/detallePlanillaMenuController');

// Listar detalles de raciones por menú dentro de las planillas
router.get('/', obtenerDetalles);

// Registrar un nuevo detalle de menú y cantidad de raciones en una planilla
router.post('/', crearDetalle);

module.exports = router;