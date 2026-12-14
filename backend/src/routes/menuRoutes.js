const express = require('express');
const router = express.Router();
const { verificarToken, permitirRoles } = require('../middlewares/auth');
const {
  obtenerMenus,
  crearMenuConReceta,
  despacharMenu,
  reportarFaltantesDeMenu,
  eliminarMenu,
} = require('../controllers/menuController');

// Listar menús registrados según filtros y sesión autenticada
router.get('/', verificarToken, obtenerMenus);

// Crear un menú junto con su receta e ingredientes (nutricionista, administrador o supervisor)
router.post('/', verificarToken, permitirRoles('nutricionista', 'administrador', 'supervisor'), crearMenuConReceta);

// Marcar un menú como despachado y descontar ingredientes de stock por FIFO (cocina o supervisión)
router.put('/:id/despachar', verificarToken, permitirRoles('cocinero', 'administrador', 'supervisor'), despacharMenu);

// Registrar faltantes de insumos detectados al preparar o despachar un menú
router.post('/:id/reportar-faltantes', verificarToken, permitirRoles('cocinero', 'administrador', 'supervisor'), reportarFaltantesDeMenu);

// Eliminar un menú existente (nutricionista, administrador o supervisor)
router.delete('/:id', verificarToken, permitirRoles('nutricionista', 'administrador', 'supervisor'), eliminarMenu);

module.exports = router;