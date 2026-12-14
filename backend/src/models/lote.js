const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');

// Lotes físicos para gestión FIFO (primero en entrar / vencer es el primero en salir)
const lote = sequelize.define('lote', {
  // Identificador único autoincremental del lote
  id_lote: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Producto al que pertenece el lote
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  // Código o número identificatorio del lote
  numero_lote: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Indica si corresponde a un producto natural/fresco sin vencimiento impreso
  es_natural_sin_vencimiento: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // Fecha y hora de ingreso o adquisición del lote
  fecha_adquisicion: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  // Fecha de vencimiento del lote (opcional en frutas, verduras y productos frescos sin etiqueta)
  fecha_vencimiento: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  // Cantidad original ingresada en el lote en la unidad base del producto
  cantidad_inicial: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  // Saldo disponible actual del lote tras descuentos FIFO
  cantidad_actual: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  // Proveedor o procedencia del lote (opcional)
  proveedor_origen: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'lotes_stock',
  timestamps: true,
});

// Relación uno-a-muchos en cascada al eliminar el producto y su contraparte en lote
producto.hasMany(lote, { foreignKey: 'id_producto', onDelete: 'CASCADE' });
lote.belongsTo(producto, { foreignKey: 'id_producto' });

module.exports = lote;