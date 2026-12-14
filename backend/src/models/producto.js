const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Catálogo general de insumos industriales y naturales con control de stock mínimo y actual
const producto = sequelize.define('producto', {
  id_producto: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre_producto: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  categoria: {
    type: DataTypes.ENUM('INDUSTRIAL', 'NATURAL'),
    allowNull: false,
    defaultValue: 'INDUSTRIAL',
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  unidad_base: {
    type: DataTypes.STRING, // 'kg', 'g', 'L', 'ml', 'unidad'
    allowNull: false,
  },
  stock_minimo: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  stock_actual: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
}, {
  tableName: 'productos',
  timestamps: true,
});

module.exports = producto;