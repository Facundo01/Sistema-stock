const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');

// Lotes físicos para gestión FIFO (primero en entrar / vencer es el primero en salir)
const lote = sequelize.define('lote', {
  id_lote: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  numero_lote: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  es_natural_sin_vencimiento: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  fecha_adquisicion: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  fecha_vencimiento: {
    type: DataTypes.DATEONLY,
    allowNull: true, // Opcional en frutas, verduras y productos frescos sin etiqueta
  },
  cantidad_inicial: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  cantidad_actual: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  proveedor_origen: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'lotes_stock',
  timestamps: true,
});

producto.hasMany(lote, { foreignKey: 'id_producto', onDelete: 'CASCADE' });
lote.belongsTo(producto, { foreignKey: 'id_producto' });

module.exports = lote;