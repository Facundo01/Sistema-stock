const express = require('express');
const router = express.Router();
const { obtenerLotes ,crearLote , resumenComprasPorFecha } = require('../controllers/loteController');

router.get('/', obtenerLotes);
router.post('/', crearLote);
router.get('/resumen-fechas', resumenComprasPorFecha);

module.exports = router;