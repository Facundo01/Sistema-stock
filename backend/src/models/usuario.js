const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Modelo Sequelize que representa la tabla "usuarios" en PostgreSQL.
// Define los roles operativos y de control del sistema hospitalario.
const usuario = sequelize.define(
  'usuario',
  {
    // Clave primaria autoincremental del usuario
    id_usuario: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      field: 'id_usuario'
    },
    // Nombre de pila del personal
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Apellido del personal
    surname: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Documento de identidad (opcional y único si se informa)
    dni: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    // Correo electrónico usado para iniciar sesión (único por cuenta)
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    // Contraseña almacenada como hash (nunca en texto plano)
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Rol funcional:
    // - 'administrador': gestión de cuentas (excepto otro admin), altas/bajas, catálogo, historiales y resúmenes
    // - 'supervisor': control operativo, pacientes, stock/compras, reportes e historiales (sin tocar usuarios)
    // - 'nutricionista': asignación y gestión de dietas/menús por paciente
    // - 'cocinero': registro de consumos/mermas y reportes de faltantes
    rol: {
      type: DataTypes.ENUM('administrador', 'supervisor', 'nutricionista', 'cocinero'),
      allowNull: false,
      defaultValue: 'cocinero'
    },
    // Bandera para habilitar o deshabilitar la cuenta sin perder trazabilidad
    activo: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  },
  {
    tableName: 'usuarios',
    timestamps: true
  }
);

module.exports = usuario;