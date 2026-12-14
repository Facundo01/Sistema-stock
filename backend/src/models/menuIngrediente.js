const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const menu = require('./menu');
const producto = require('./producto');

// Detalle de ingredientes y cantidades exactas (ej. 200 g de pollo, 30 g de arroz) por cada menú
const menuIngrediente = sequelize.define('menu_ingrediente', {
  // Identificador único autoincremental del ítem de ingrediente
  id_menu_ingrediente: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Menú al que pertenece este ingrediente
  id_menu: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: menu, key: 'id_menu' },
  },
  // Producto del inventario utilizado como ingrediente
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  // Cantidad requerida del ingrediente según la unidad_medida indicada
  cantidad_ingrediente: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  // Unidad de medida del ingrediente (se convertirá a la unidad base del producto al descontar)
  unidad_medida: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'g',
  },
  // Observación o forma de preparación específica para el ingrediente
  preparacion_nota: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'menu_ingredientes',
  timestamps: false,
});

// Asociaciones con eliminación en cascada al borrar el menú y vinculación con el producto
menu.hasMany(menuIngrediente, { as: 'ingredientes', foreignKey: 'id_menu', onDelete: 'CASCADE' });
menuIngrediente.belongsTo(menu, { foreignKey: 'id_menu' });
menuIngrediente.belongsTo(producto, { foreignKey: 'id_producto' });

module.exports = menuIngrediente;