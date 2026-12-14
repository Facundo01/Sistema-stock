const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const paciente = require('./paciente');
const usuario = require('./usuario');

// Bitácora clínica y de acompañantes asociada a cada paciente (persiste incluso tras el alta médica)
const historialPaciente = sequelize.define('historial_paciente', {
  // Identificador único autoincremental de cada entrada del historial
  id_historial: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Paciente al que pertenece el registro histórico
  id_paciente: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: paciente, key: 'id_paciente' },
  },
  // Usuario que registró el evento (opcional si el usuario fue eliminado o el evento es automático)
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Categoría del evento clínico o de gestión alimentaria registrado
  tipo_evento: {
    type: DataTypes.STRING, // 'INGRESO', 'ACTUALIZACION_CLINICA', 'CAMBIO_ACOMPANANTE', 'MENU_ASIGNADO', 'MENU_DESPACHADO', 'ALTA_MEDICA'
    allowNull: false,
  },
  // Resumen legible del cambio, ingreso, menú o alta médica
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  // Captura JSON del estado del registro antes o después del evento
  datos_snapshot: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
  // Fecha y hora en que se asentó el evento en el historial
  fecha_registro: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'historial_pacientes',
  timestamps: false,
});

// Asociaciones entre historial de paciente, ficha del paciente y usuario responsable
paciente.hasMany(historialPaciente, { foreignKey: 'id_paciente' });
historialPaciente.belongsTo(paciente, { foreignKey: 'id_paciente' });
historialPaciente.belongsTo(usuario, { foreignKey: 'id_usuario', constraints: false });

module.exports = historialPaciente;