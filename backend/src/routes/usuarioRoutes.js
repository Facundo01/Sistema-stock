const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Registrar nuevo personal: solo el administrador puede crear cuentas de personal
router.post(
  '/registro',
  verificarToken,
  permitirRoles('administrador'),
  usuarioController.registrarusuario
);

// Autenticación de usuario y emisión de token JWT
router.post('/login', usuarioController.loginusuario);

// Obtener listado de personal: habilitado para administrador y supervisor
router.get(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  usuarioController.obtenerusuarios
);

// Eliminar usuario: solo el administrador (la regla de negocio impide borrar administradores o a sí mismo)
router.delete(
  '/:id',
  verificarToken,
  permitirRoles('administrador'),
  usuarioController.eliminarusuario
);

// Restablecer contraseña de un usuario: solo el administrador
router.put(
  '/:id/reset-password',
  verificarToken,
  permitirRoles('administrador'),
  usuarioController.resetearPassword
);

module.exports = router;