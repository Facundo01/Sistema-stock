const express = require('express');
const router = express.Router();
const productoController = require('../controllers/productoController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Consultar inventario actual (todos los roles autenticados)
router.get(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor', 'nutricionista', 'cocinero'),
  productoController.obtenerProductos
);

// Crear producto o sumar stock/compra (administrador y supervisor)
router.post(
  '/',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  productoController.crearProducto
);

// Eliminar producto del catálogo (administrador y supervisor)
router.delete(
  '/:id',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  productoController.eliminarProducto
);

// Obtener historial y resumen mensual de compras (administrador y supervisor)
router.get(
  '/compras',
  verificarToken,
  permitirRoles('administrador', 'supervisor'),
  productoController.obtenerHistorialCompras
);

module.exports = router;