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

router.get('/', verificarToken, obtenerPacientes);
router.get('/:id/historial', verificarToken, obtenerHistorialMedicoPaciente);
router.post('/', verificarToken, permitirRoles('administrador', 'supervisor'), crearPaciente);
router.put('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), actualizarPaciente);
router.delete('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), darAltaPaciente);

module.exports = router;