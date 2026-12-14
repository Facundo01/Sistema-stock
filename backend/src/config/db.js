const { Sequelize } = require('sequelize');
require('dotenv').config();

// Crea la instancia de conexión hacia Supabase (Nube) con timeout corto para detectar falta de internet rápido
const crearInstanciaCloud = () => {
  // Priorizar DATABASE_URL si está definida en el entorno
  if (process.env.DATABASE_URL) {
    return new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: false },
        connectTimeout: 4000,
      },
      pool: { max: 5, min: 0, acquire: 5000, idle: 10000 },
    });
  }

  // Construir la conexión usando variables de entorno individuales de la base en la nube
  return new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      logging: false,
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: false },
        connectTimeout: 4000,
      },
    }
  );
};

// Crea la instancia de conexión hacia PostgreSQL local (pgAdmin)
const crearInstanciaLocal = () => {
  return new Sequelize(
    process.env.DB_LOCAL_NAME || 'stock_hospital_local',
    process.env.DB_LOCAL_USER || 'postgres',
    process.env.DB_LOCAL_PASS || 'postgres',
    {
      host: process.env.DB_LOCAL_HOST || 'localhost',
      port: Number(process.env.DB_LOCAL_PORT) || 5432,
      dialect: 'postgres',
      logging: false,
    }
  );
};

// Determinar el modo inicial de conexión (auto, local o cloud) y preparar la instancia activa
const mode = (process.env.DB_MODE || 'auto').toLowerCase();
const sequelize = mode === 'local' ? crearInstanciaLocal() : crearInstanciaCloud();
let activeMode = mode === 'local' ? 'LOCAL' : 'NUBE';

// Verifica conexión en la nube y, si falla por red/internet, conmuta automáticamente a PostgreSQL local
const conectarBaseDeDatos = async () => {
  // Si se forzó el modo local, autenticar directamente contra PostgreSQL local
  if (mode === 'local') {
    await sequelize.authenticate();
    activeMode = 'LOCAL';
    return { sequelize, mode: activeMode };
  }

  try {
    // Intentar autenticar contra la base de datos en la nube
    await sequelize.authenticate();
    activeMode = 'NUBE';
    return { sequelize, mode: activeMode };
  } catch (err) {
    // Propagar el error si el modo estricto es cloud
    if (mode === 'cloud') throw err;

    console.warn('⚠️ Sin conexión a Supabase (Nube). Cambiando automáticamente a PostgreSQL LOCAL...');
    const localSeq = crearInstanciaLocal();
    await localSeq.authenticate();

    // Redirige el connectionManager y opciones de la instancia principal hacia la BD local
    sequelize.connectionManager = localSeq.connectionManager;
    sequelize.options = localSeq.options;
    sequelize.config = localSeq.config;
    activeMode = 'LOCAL';
    return { sequelize, mode: activeMode };
  }
};

// Devuelve el modo de conexión actualmente activo ('NUBE' o 'LOCAL')
const obtenerModoBD = () => activeMode;

module.exports = sequelize;
module.exports.conectarBaseDeDatos = conectarBaseDeDatos;
module.exports.obtenerModoBD = obtenerModoBD;