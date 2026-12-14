const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const menu = require('./menu');
const producto = require('./producto');

// Detalle de ingredientes y cantidades exactas (ej. 200 g de pollo, 30 g de arroz) por cada menú
const menuIngrediente = sequelize.define('menu_ingrediente', {
  id_menu_ingrediente: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_menu: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: menu, key: 'id_menu' },
  },
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  cantidad_ingrediente: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  unidad_medida: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'g',
  },
  preparacion_nota: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'menu_ingredientes',
  timestamps: false,
});

menu.hasMany(menuIngrediente, { as: 'ingredientes', foreignKey: 'id_menu', onDelete: 'CASCADE' });
menuIngrediente.belongsTo(menu, { foreignKey: 'id_menu' });
menuIngrediente.belongsTo(producto, { foreignKey: 'id_producto' });

module.exports = menuIngrediente;