const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Catálogo general de insumos industriales y naturales con control de stock mínimo y actual
const producto = sequelize.define('producto', {
  // Identificador único autoincremental del producto
  id_producto: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Nombre descriptivo del insumo o alimento
  nombre_producto: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Clasificación del insumo ('INDUSTRIAL' o 'NATURAL') para reglas de vencimiento y trazabilidad
  categoria: {
    type: DataTypes.ENUM('INDUSTRIAL', 'NATURAL'),
    allowNull: false,
    defaultValue: 'INDUSTRIAL',
  },
  // Detalle o especificaciones adicionales del producto (opcional)
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Unidad base de inventario ('kg', 'g', 'L', 'ml', 'unidad') usada para cálculos FIFO y stock
  unidad_base: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Umbral mínimo de existencias para alertar faltantes o reposición
  stock_minimo: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  // Existencia total disponible en la unidad base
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