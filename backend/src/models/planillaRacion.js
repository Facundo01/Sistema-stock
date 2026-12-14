const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const usuario = require('./usuario');

// Planilla de raciones creada por un usuario para agrupar asignaciones por sector o menú en un turno
const planillaRacion = sequelize.define('planillaRacion', {
  // Identificador único autoincremental de la planilla de raciones
  id_planilla: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // ID del usuario responsable que creó la planilla
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: usuario,
      key: 'id_usuario'
    }
  },
  // Fecha en que se emite o registra la planilla
  fecha_creacion: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  // Turno o comida correspondiente a la planilla (ej. 'Almuerzo', 'Cena', 'Desayuno')
  tipo_comida: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  tableName: 'planillas_raciones',
  timestamps: true
});

// Relación: Un usuario crea muchas planillas de raciones
usuario.hasMany(planillaRacion, { foreignKey: 'id_usuario' });
planillaRacion.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = planillaRacion;