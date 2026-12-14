const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');
const usuario = require('./usuario');

// Registro histórico de consumos de cocina, despachos de menú y mermas descontados por FIFO
const consumo = sequelize.define('consumo', {
  id_consumo: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: usuario, key: 'id_usuario' },
  },
  id_menu: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  cantidad_consumida: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 0,
  },
  unidad_consumo: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'unidad', // Evita error NOT NULL al alterar tablas con registros previos en Supabase
  },
  detalle_lotes_fifo: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  motivo: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'Preparación en cocina',
  },
  fecha_consumo: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'consumos',
  timestamps: false,
});

producto.hasMany(consumo, { foreignKey: 'id_producto' });
consumo.belongsTo(producto, { foreignKey: 'id_producto' });
usuario.hasMany(consumo, { foreignKey: 'id_usuario' });
consumo.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = consumo;