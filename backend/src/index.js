// ARCHIVO PRINCIPAL DEL BACKEND (index.js)

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/db');

// Importación de modelos para asegurar su registro en Sequelize antes de sincronizar
const usuario = require('./models/usuario');
require('./models/producto');
require('./models/compra');
require('./models/auditoria');
require('./models/lote');
require('./models/consumo');
require('./models/sector');
require('./models/menu');
require('./models/menuIngrediente');
require('./models/planillaRacion');
require('./models/planillaSector');
require('./models/detallePlanillaMenu');
require('./models/paciente');
require('./models/reporteFaltante');

const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Registro de rutas REST
app.use('/api/usuarios', require('./routes/usuarioRoutes'));
app.use('/api/productos', require('./routes/productoRoutes'));
app.use('/api/auditoria', require('./routes/auditoriaRoutes'));
app.use('/api/lotes', require('./routes/loteRoutes'));
app.use('/api/consumos', require('./routes/consumoRoutes'));
app.use('/api/sectores', require('./routes/sectorRoutes'));
app.use('/api/menus', require('./routes/menuRoutes'));
app.use('/api/menu-ingredientes', require('./routes/menuIngredienteRoutes'));
app.use('/api/planillas-raciones', require('./routes/planillaRacionRoutes'));
app.use('/api/planilla-sectores', require('./routes/planillaSectorRoutes'));
app.use('/api/detalle-planilla-menu', require('./routes/detallePlanillaMenuRoutes'));
app.use('/api/pacientes', require('./routes/pacienteRoutes'));
app.use('/api/reportes', require('./routes/reporteFaltanteRoutes'));

// Siembra inicial de usuarios de prueba si no existen
const crearusuariosPorDefecto = async () => {
  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123', salt);

    const adminExistente = await usuario.findOne({ where: { email: 'admin@hospital.com' } });
    if (!adminExistente) {
      await usuario.create({
        name: 'Administrador',
        surname: 'General',
        email: 'admin@hospital.com',
        password: passwordHash,
        rol: 'administrador',
        activo: true
      });
      console.log('[SEED] Admin creado: admin@hospital.com / 123');
    }

    const supervisorExistente = await usuario.findOne({ where: { email: 'supervisor@hospital.com' } });
    if (!supervisorExistente) {
      await usuario.create({
        name: 'Laura',
        surname: 'Méndez',
        email: 'supervisor@hospital.com',
        password: passwordHash,
        rol: 'supervisor',
        activo: true
      });
      console.log('[SEED] Supervisor creado: supervisor@hospital.com / 123');
    }

    const nutricionistaExistente = await usuario.findOne({ where: { email: 'nutricionista@hospital.com' } });
    if (!nutricionistaExistente) {
      await usuario.create({
        name: 'Ana',
        surname: 'Gómez',
        email: 'nutricionista@hospital.com',
        password: passwordHash,
        rol: 'nutricionista',
        activo: true
      });
      console.log('[SEED] Nutricionista creado: nutricionista@hospital.com / 123');
    }

    const cocineroExistente = await usuario.findOne({ where: { email: 'cocinero@hospital.com' } });
    if (!cocineroExistente) {
      await usuario.create({
        name: 'Carlos',
        surname: 'Pérez',
        email: 'cocinero@hospital.com',
        password: passwordHash,
        rol: 'cocinero',
        activo: true
      });
      console.log('[SEED] Cocinero creado: cocinero@hospital.com / 123');
    }
  } catch (error) {
    console.error('Error al intentar crear usuarios por defecto:', error);
  }
};

// Sincronización de modelos con PostgreSQL y arranque del servidor
sequelize
  .sync({ alter: true })
  .then(async () => {
    console.log('Base de datos conectada y sincronizada correctamente.');
    await crearusuariosPorDefecto();
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en el puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('No se pudo conectar a la base de datos:', err);
  });