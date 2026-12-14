const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Modelo de usuarios del sistema hospitalario con soporte para perfil completo y clave temporal
const usuario = sequelize.define('usuario', {
  id_usuario: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  surname: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  dni: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  matricula: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  rol: {
    type: DataTypes.ENUM('administrador', 'supervisor', 'nutricionista', 'cocinero'),
    allowNull: false,
    defaultValue: 'cocinero',
  },
  avatar_color: {
    type: DataTypes.STRING,
    defaultValue: '#2563eb',
  },
  debe_cambiar_password: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'usuarios',
  timestamps: true,
});

module.exports = usuario;