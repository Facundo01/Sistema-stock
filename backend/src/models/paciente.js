const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Modelo del censo de pacientes internados y los datos completos de su acompañante
const paciente = sequelize.define('paciente', {
  id_paciente: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  apellido: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  dni: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  patologia: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  habitacion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  cama: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  acompanante: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  acompanante_dni: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  acompanante_celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  acompanante_parentesco: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  fecha_ingreso: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  fecha_alta: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'pacientes',
  timestamps: true,
});

module.exports = paciente;