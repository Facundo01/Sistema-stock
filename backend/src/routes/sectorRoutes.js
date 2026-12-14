const express = require('express');
const router = express.Router();
const { obtenerSectores, crearSector } = require('../controllers/sectorController');

// Listar sectores destinatarios registrados en el hospital
router.get('/', obtenerSectores);

// Registrar un nuevo sector destinatario de raciones
router.post('/', crearSector);

module.exports = router;