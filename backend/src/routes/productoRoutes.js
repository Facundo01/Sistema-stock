const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middlewares/auth');
const {
  obtenerProductos,
  crearOSumarProducto,
  eliminarProducto,
  obtenerHistorialCompras,
} = require('../controllers/productoController');

router.get('/', verificarToken, obtenerProductos);
router.get('/compras', verificarToken, permitirRoles('administrador', 'supervisor'), obtenerHistorialCompras);
router.post('/', verificarToken, permitirRoles('administrador', 'supervisor'), crearOSumarProducto);
router.delete('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), eliminarProducto);

module.exports = router;