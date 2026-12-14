const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Modelo de usuarios del sistema hospitalario con soporte para perfil completo y clave temporal
const usuario = sequelize.define('usuario', {
  // Identificador único autoincremental del usuario
  id_usuario: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Nombre de pila del usuario
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Apellido del usuario
  surname: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Documento nacional de identidad (opcional y único cuando se informa)
  dni: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  // Teléfono celular de contacto del usuario (opcional)
  celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Matrícula profesional si aplica al rol o área del usuario (opcional)
  matricula: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Correo electrónico único usado para autenticación y notificaciones
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  // Contraseña hasheada con bcrypt
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Rol operativo que determina permisos en rutas y acciones del sistema
  rol: {
    type: DataTypes.ENUM('administrador', 'supervisor', 'nutricionista', 'cocinero'),
    allowNull: false,
    defaultValue: 'cocinero',
  },
  // Color hexadecimal asignado al avatar del usuario en la interfaz
  avatar_color: {
    type: DataTypes.STRING,
    defaultValue: '#2563eb',
  },
  // Indica si el usuario debe actualizar su contraseña (ej. tras alta o reseteo temporal)
  debe_cambiar_password: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // Indica si la cuenta está habilitada para iniciar sesión
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'usuarios',
  timestamps: true,
});

module.exports = usuario;