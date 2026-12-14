const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Modelo del censo de pacientes internados y los datos completos de su acompañante
const paciente = sequelize.define('paciente', {
  // Identificador único autoincremental del paciente
  id_paciente: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Nombre del paciente
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Apellido del paciente
  apellido: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Documento nacional de identidad del paciente
  dni: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Teléfono celular de contacto del paciente (opcional)
  celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Diagnóstico o patología principal asociada a la internación
  patologia: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Notas clínicas o dietéticas adicionales (opcional)
  observaciones: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Identificación de la habitación asignada
  habitacion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Identificación de la cama dentro de la habitación
  cama: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Nombre completo del acompañante responsable (opcional)
  acompanante: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // DNI del acompañante responsable (opcional)
  acompanante_dni: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Teléfono celular del acompañante (opcional)
  acompanante_celular: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Vínculo o parentesco del acompañante con el paciente (opcional)
  acompanante_parentesco: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Fecha y hora de ingreso al censo hospitalario
  fecha_ingreso: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  // Fecha y hora en que se registró el alta médica (nulo mientras siga activo)
  fecha_alta: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  // Indica si el paciente continúa internado (true) o dado de alta (false)
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'pacientes',
  timestamps: true,
});

module.exports = paciente;