const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Sectores o áreas destinatarias de raciones y despachos dentro del hospital
const sector = sequelize.define('sector', {
  // Identificador único autoincremental del sector
  id_sector: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // Nombre único del sector hospitalario (ej. Pediatría, Internación, Guardia)
  nombre_sector: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  }
}, {
  tableName: 'sectores_destinatarios',
  timestamps: true
});

module.exports = sector;