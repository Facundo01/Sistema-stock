const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const paciente = require('./paciente');
const usuario = require('./usuario');

// Bitácora clínica y de acompañantes asociada a cada paciente (persiste incluso tras el alta médica)
const historialPaciente = sequelize.define('historial_paciente', {
  id_historial: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_paciente: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: paciente, key: 'id_paciente' },
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  tipo_evento: {
    type: DataTypes.STRING, // 'INGRESO', 'ACTUALIZACION_CLINICA', 'CAMBIO_ACOMPANANTE', 'MENU_ASIGNADO', 'MENU_DESPACHADO', 'ALTA_MEDICA'
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  datos_snapshot: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
  fecha_registro: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'historial_pacientes',
  timestamps: false,
});

paciente.hasMany(historialPaciente, { foreignKey: 'id_paciente' });
historialPaciente.belongsTo(paciente, { foreignKey: 'id_paciente' });
historialPaciente.belongsTo(usuario, { foreignKey: 'id_usuario', constraints: false });

module.exports = historialPaciente;