/** 
 * Configuracion de la instancia de Sequelize para la conexion a PostgreSQL.
 * Utiliza 'DATABASE_URL' si esta definida (entornos en la nube con SSL) o las
 * credenciales individuales de entorno para conexion local
 * 
 * @module config/db
*/
const { Sequelize } = require('sequelize');
require('dotenv').config(); //Carga las variables desde el archivo .env

//Si existe DATABASE_URL (ej. despliegue remoto), conecta usando esa cadena con SSL
//de lo contrario, usa los parametros individuales de base de datos locales.

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false, //Descativa el log de consultas SQL en consola
      dialectOptions: {
        ssl: {
          require: true, //Exige conexion segura SSL
          rejectUnauthorized: false // Permite certificados autofirmados o gestionados por el proveedor
        }
      }
    })
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST,
        dialect: 'postgres',
        logging: false
      }
    );

module.exports = sequelize; // Exporta la instancia para modelos y sincronizacion en index.js