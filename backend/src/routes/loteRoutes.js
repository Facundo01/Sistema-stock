const express = require('express');
const router = express.Router();
const { obtenerLotes, crearLote } = require('../controllers/loteController');

// Listar lotes de stock registrados para control FIFO y vencimientos
router.get('/', obtenerLotes);

// Registrar un nuevo lote asociado a un producto del inventario
router.post('/', crearLote);

module.exports = router;