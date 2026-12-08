const express = require('express');
const router = express.Router();
const pacienteController = require('../controllers/pacienteController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Alta de paciente: administrador y supervisor
router.post(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  pacienteController.registrarPaciente
);

// Consulta de censo de pacientes: todos los roles autenticados
router.get(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor', 'nutricionista', 'cocinero'),
  pacienteController.obtenerPacientes
);

// Baja / alta médica de paciente: administrador y supervisor
router.delete(
  '/:id',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  pacienteController.eliminarPaciente
);

module.exports = router;