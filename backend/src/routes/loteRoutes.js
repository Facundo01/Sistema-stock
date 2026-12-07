const express = require('express');
const router = express.Router();
const { obtenerLotes, crearLote } = require('../controllers/loteController');
const { getHistorialCompras } = require('../controllers/histocomControllers');

router.get('/', obtenerLotes);
router.post('/', crearLote);
router.get('/historial-compras', getHistorialCompras);

module.exports = router;