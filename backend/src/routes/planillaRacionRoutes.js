const express = require('express');
const router = express.Router();
const { obtenerPlanillasRaciones, crearPlanillaRacion } = require('../controllers/planillaRacionController');

// Listar planillas de raciones registradas
router.get('/', obtenerPlanillasRaciones);

// Crear una nueva planilla de raciones para un turno y fecha determinados
router.post('/', crearPlanillaRacion);

module.exports = router;