const express = require('express');
const router = express.Router();
const reporteController = require('../controllers/reporteFaltanteController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Crear reporte de faltantes: cocinero, administrador y supervisor
router.post(
  '/',
  verificarToken,
  permitirRoles('cocinero', 'administrador', 'supervisor'),
  reporteController.crearReporte
);

// Consultar reportes de faltantes
router.get(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor', 'cocinero'),
  reporteController.obtenerReportes
);

// Marcar reporte como resuelto: administrador y supervisor
router.put(
  '/:id/resolver',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  reporteController.resolverReporte
);

module.exports = router;