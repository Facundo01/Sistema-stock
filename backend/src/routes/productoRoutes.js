const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middlewares/auth');
const {
  obtenerProductos,
  crearOSumarProducto,
  eliminarProducto,
  obtenerHistorialCompras,
} = require('../controllers/productoController');

// Listar catálogo de productos e insumos con su stock actual
router.get('/', verificarToken, obtenerProductos);

// Consultar el historial de compras e ingresos de stock (administrador o supervisor)
router.get('/compras', verificarToken, permitirRoles('administrador', 'supervisor'), obtenerHistorialCompras);

// Crear un nuevo producto o sumar stock a uno existente (administrador o supervisor)
router.post('/', verificarToken, permitirRoles('administrador', 'supervisor'), crearOSumarProducto);

// Eliminar un producto del catálogo (administrador o supervisor)
router.delete('/:id', verificarToken, permitirRoles('administrador', 'supervisor'), eliminarProducto);

module.exports = router;