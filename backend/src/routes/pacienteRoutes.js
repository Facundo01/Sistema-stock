const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middlewares/auth');
const {
  obtenerPacientes,
  crearPaciente,
  actualizarPaciente,
  darAltaPaciente,
  obtenerHistorialMedicoPaciente,
} = require('../controllers/pacienteController');

// Listar pacientes internados o registrados según sesión autenticada
router.get('/', verificarToken, obtenerPacientes);

// Consultar el historial médico y dietético asociado a un paciente
router.get('/:id/historial', verificarToken, obtenerHistorialMedicoPaciente);

// Registrar un nuevo paciente en el censo (administrador o supervisor)
router.post('/', verificarToken, permitirRoles('administrador', 'supervisor'), crearPaciente);

// Actualizar datos del paciente o de su acompañante (administrador o supervisor)
router.put('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), actualizarPaciente);

// Registrar el alta médica del paciente mediante eliminación lógica o baja del censo
router.delete('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), darAltaPaciente);

module.exports = router;