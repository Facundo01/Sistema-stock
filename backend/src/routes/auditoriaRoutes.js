const express = require('express');
const router = express.Router();
const auditoriaController = require('../controllers/auditoriaController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Consultar historial de auditoría: habilitado para administrador y supervisor
router.get(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  auditoriaController.obtenerAuditorias
);

module.exports = router;