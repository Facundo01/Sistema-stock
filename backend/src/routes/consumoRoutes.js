const express = require('express'); //
const router = express.Router(); //
const consumoController = require('../controllers/consumoController'); // Importar el controlador de consumo
const { verificarToken, permitirRoles } = require('../middlewares/auth'); // Importar middleware de autenticación y autorización

// Registrar consumo/merma (Accesible por cocinero y administrador)
router.post('/', verificarToken, permitirRoles('cocinero', 'administrador'), consumoController.registrarConsumo);

// Obtener listados de consumos
router.get('/', verificarToken, consumoController.obtenerConsumos); //  
router.get('/resumen-fechas', verificarToken, consumoController.resumenConsumosPorFecha);
module.exports = router; // Exportar las rutas de consumo