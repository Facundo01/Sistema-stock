const express = require('express');
const router = express.Router();
const { obtenerPlanillaSectores, crearPlanillaSector } = require('../controllers/planillaSectorController');

// Listar asignaciones de raciones solicitadas por sector en las planillas
router.get('/', obtenerPlanillaSectores);

// Registrar una asignación de raciones para un sector dentro de una planilla
router.post('/', crearPlanillaSector);

module.exports = router;