const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const planillaRacion = require('./planillaRacion');
const sector = require('./sector');

// Tabla intermedia que vincula planillas de raciones con sectores y registra las raciones solicitadas por sector
const planillaSector = sequelize.define('planillaSector', {
  // Clave primaria compuesta: ID de la planilla de raciones asociada
  id_planilla: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: planillaRacion,
      key: 'id_planilla'
    }
  },
  // Clave primaria compuesta: ID del sector hospitalario destinatario
  id_sector: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: sector,
      key: 'id_sector'
    }
  },
  // Cantidad de raciones pedidas para este sector en la planilla
  raciones_solicitadas: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'planilla_sectores',
  timestamps: true
});

// Relaciones N:N entre planillas de raciones y sectores
planillaRacion.belongsToMany(sector, { through: planillaSector, foreignKey: 'id_planilla' });
sector.belongsToMany(planillaRacion, { through: planillaSector, foreignKey: 'id_sector' });

// Relaciones directas uno-a-muchos y muchos-a-uno para consultas con include sobre la tabla intermedia
planillaRacion.hasMany(planillaSector, { foreignKey: 'id_planilla' });
planillaSector.belongsTo(planillaRacion, { foreignKey: 'id_planilla' });

sector.hasMany(planillaSector, { foreignKey: 'id_sector' });
planillaSector.belongsTo(sector, { foreignKey: 'id_sector' });

module.exports = planillaSector;