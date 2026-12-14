const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const planillaRacion = require('./planillaRacion');
const menu = require('./menu');

// Tabla intermedia que vincula planillas de raciones con menús y define la cantidad de raciones por menú
const detallePlanillaMenu = sequelize.define('detallePlanillaMenu', {
  // Clave primaria compuesta: ID de la planilla de raciones asociada
  id_planilla: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: planillaRacion,
      key: 'id_planilla'
    }
  },
  // Clave primaria compuesta: ID del menú asignado a la planilla
  id_menu: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: menu,
      key: 'id_menu'
    }
  },
  // Cantidad de raciones solicitadas para este menú dentro de la planilla
  cantidad_raciones: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'detalle_planilla_menu',
  timestamps: true
});

// Relaciones N:N entre planillas de raciones y menús a través de la tabla detalle
planillaRacion.belongsToMany(menu, { through: detallePlanillaMenu, foreignKey: 'id_planilla' });
menu.belongsToMany(planillaRacion, { through: detallePlanillaMenu, foreignKey: 'id_menu' });

// Relaciones directas uno-a-muchos y muchos-a-uno para consultas con include sobre el detalle
planillaRacion.hasMany(detallePlanillaMenu, { foreignKey: 'id_planilla' });
detallePlanillaMenu.belongsTo(planillaRacion, { foreignKey: 'id_planilla' });

menu.hasMany(detallePlanillaMenu, { foreignKey: 'id_menu' });
detallePlanillaMenu.belongsTo(menu, { foreignKey: 'id_menu' });

module.exports = detallePlanillaMenu;