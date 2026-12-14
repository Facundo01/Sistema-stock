// ARCHIVO PRINCIPAL DEL BACKEND
// Importa Express, el framework para crear el servidor web y las rutas HTTP.
const express = require('express');

// Importa CORS, un middleware que permite que el frontend (otro puerto/dominio)
// haga peticiones a este backend.
const cors = require('cors');

// Carga las variables del archivo oculto '.env' hacia 'process.env'
require('dotenv').config();

// Importa la conexión híbrida a PostgreSQL (Supabase Nube con respaldo automático Local)
const sequelize = require('./config/db');
const { conectarBaseDeDatos, obtenerModoBD } = require('./config/db');

// Importación del modelo de usuario para la siembra inicial y registro en Sequelize
const usuario = require('./models/usuario');

// Ejecuta el código de cada archivo de modelo para que Sequelize los registre
// en memoria y conozca sus tablas y relaciones antes de sincronizar:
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
require('./models/historialPaciente');
require('./models/reporteFaltante');

// Librería para hashear contraseñas de usuarios al crear cuentas iniciales
const bcrypt = require('bcryptjs');

// Instancia de la aplicación Express y puerto de escucha configurable por entorno
const app = express();
const PORT = process.env.PORT || 3000;

// Habilita CORS y parseo automático de cuerpos JSON en las peticiones entrantes
app.use(cors());
app.use(express.json());

// Endpoint informativo para verificar en tiempo real si el servidor corre en NUBE o LOCAL
app.get('/api/sistema/estado', (req, res) => {
  res.json({
    estado: 'activo',
    modo_bd: obtenerModoBD(),
    mensaje: obtenerModoBD() === 'NUBE'
      ? 'Conectado a Supabase (Nube)'
      : 'Conectado a PostgreSQL Local (Modo sin internet)',
  });
});

// Registro de rutas REST (manteniendo la estructura de carpetas original)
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

// Siembra inicial de usuarios de prueba si no existen en la base activa (Nube o Local)
const crearusuariosPorDefecto = async () => {
  try {
    // Genera un hash común con clave temporal "123" para los usuarios semilla
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123', salt);

    // Crea el usuario administrador si aún no existe
    const adminExistente = await usuario.findOne({ where: { email: 'admin@hospital.com' } });
    if (!adminExistente) {
      await usuario.create({
        name: 'Administrador',
        surname: 'General',
        dni: '10000001',
        celular: '3873000001',
        email: 'admin@hospital.com',
        password: passwordHash,
        rol: 'administrador',
        activo: true,
      });
      console.log('[SEED] Admin creado: admin@hospital.com / 123');
    }

    // Crea el usuario supervisor si aún no existe
    const supervisorExistente = await usuario.findOne({ where: { email: 'supervisor@hospital.com' } });
    if (!supervisorExistente) {
      await usuario.create({
        name: 'Laura',
        surname: 'Méndez',
        dni: '10000002',
        celular: '3873000002',
        email: 'supervisor@hospital.com',
        password: passwordHash,
        rol: 'supervisor',
        activo: true,
      });
      console.log('[SEED] Supervisor creado: supervisor@hospital.com / 123');
    }

    // Crea el usuario nutricionista si aún no existe
    const nutricionistaExistente = await usuario.findOne({ where: { email: 'nutricionista@hospital.com' } });
    if (!nutricionistaExistente) {
      await usuario.create({
        name: 'Ana',
        surname: 'Gómez',
        dni: '10000003',
        celular: '3873000003',
        matricula: 'MP-4521',
        email: 'nutricionista@hospital.com',
        password: passwordHash,
        rol: 'nutricionista',
        activo: true,
      });
      console.log('[SEED] Nutricionista creado: nutricionista@hospital.com / 123');
    }

    // Crea el usuario cocinero si aún no existe
    const cocineroExistente = await usuario.findOne({ where: { email: 'cocinero@hospital.com' } });
    if (!cocineroExistente) {
      await usuario.create({
        name: 'Carlos',
        surname: 'Pérez',
        dni: '10000004',
        celular: '3873000004',
        email: 'cocinero@hospital.com',
        password: passwordHash,
        rol: 'cocinero',
        activo: true,
      });
      console.log('[SEED] Cocinero creado: cocinero@hospital.com / 123');
    }
  } catch (error) {
    console.error('Error al intentar crear usuarios por defecto:', error);
  }
};

// Conexión híbrida, sincronización de modelos con PostgreSQL y arranque del servidor
const iniciarServidor = async () => {
  try {
    // Intenta conectar a la base en la nube o caer en la instancia local
    const { mode } = await conectarBaseDeDatos();
    // Sincroniza tablas y columnas definidas en Sequelize sin borrar datos existentes
    await sequelize.sync({ alter: true });
    console.log(`Base de datos (${mode}) conectada y sincronizada correctamente.`);
    // Asegura la existencia de cuentas base para pruebas y operación inicial
    await crearusuariosPorDefecto();
    // Levanta el servidor HTTP en el puerto configurado
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en el puerto ${PORT} [Modo BD: ${mode}]`);
    });
  } catch (err) {
    console.error('No se pudo conectar a ninguna base de datos (ni Nube ni Local):', err);
  }
};

// Ejecuta el arranque principal del backend
iniciarServidor();