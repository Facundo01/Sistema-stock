const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');
const usuario = require('./usuario');

// Registro histórico de consumos de cocina, despachos de menú y mermas descontados por FIFO
const consumo = sequelize.define('consumo', {
  // Identificador único autoincremental del registro de consumo
  id_consumo: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Producto descontado del inventario
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  // Usuario que registró el consumo o ejecutó el despacho
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: usuario, key: 'id_usuario' },
  },
  // Menú asociado cuando el consumo proviene de despachar una receta
  id_menu: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Cantidad descontada expresada en la unidad base del producto
  cantidad_consumida: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  // Unidad en la que se expresa la cantidad consumida
  unidad_consumo: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'unidad', // Evita error NOT NULL al alterar tablas con registros previos en Supabase
  },
  // Trazabilidad textual de los lotes descontados y cantidades por lote
  detalle_lotes_fifo: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Motivo del movimiento (consumo manual, despacho de menú, merma o descarte)
  motivo: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'Preparación en cocina',
  },
  // Fecha y hora en que se registró el consumo
  fecha_consumo: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'consumos',
  timestamps: false,
});

// Asociaciones entre consumo, producto y usuario
producto.hasMany(consumo, { foreignKey: 'id_producto' });
consumo.belongsTo(producto, { foreignKey: 'id_producto' });
usuario.hasMany(consumo, { foreignKey: 'id_usuario' });
consumo.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = consumo;