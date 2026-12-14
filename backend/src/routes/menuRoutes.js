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

router.get('/', verificarToken, obtenerMenus);
router.post('/', verificarToken, permitirRoles('nutricionista', 'administrador', 'supervisor'), crearMenuConReceta);
router.put('/:id/despachar', verificarToken, permitirRoles('cocinero', 'administrador', 'supervisor'), despacharMenu);
router.post('/:id/reportar-faltantes', verificarToken, permitirRoles('cocinero', 'administrador', 'supervisor'), reportarFaltantesDeMenu);
router.delete('/:id', verificarToken, permitirRoles('nutricionista', 'administrador', 'supervisor'), eliminarMenu);

module.exports = router;