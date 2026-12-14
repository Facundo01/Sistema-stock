const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middlewares/auth');
const {
  loginUsuario,
  obtenerMiPerfil,
  actualizarMiPerfil,
  cambiarMiPassword,
  obtenerUsuarios,
  registrarUsuario,
  editarUsuarioPorAdmin,
  resetearPasswordTemporal,
  eliminarUsuario,
} = require('../controllers/usuarioController');

// Autenticar usuario y emitir credenciales o token de sesión
router.post('/login', loginUsuario);

// Rutas de perfil propio para cualquier rol autenticado (estilo cuenta personal)
router.get('/mi-perfil', verificarToken, obtenerMiPerfil);
router.put('/mi-perfil', verificarToken, actualizarMiPerfil);
router.put('/mi-password', verificarToken, cambiarMiPassword);

// Rutas de administración de cuentas (solo administrador)
router.get('/', verificarToken, permitirRoles('administrador'), obtenerUsuarios);
router.post('/registro', verificarToken, permitirRoles('administrador'), registrarUsuario);
router.put('/:id', verificarToken, permitirRoles('administrador'), editarUsuarioPorAdmin);
router.put('/:id/reset-password', verificarToken, permitirRoles('administrador'), resetearPasswordTemporal);
router.delete('/:id', verificarToken, permitirRoles('administrador'), eliminarUsuario);

module.exports = router;