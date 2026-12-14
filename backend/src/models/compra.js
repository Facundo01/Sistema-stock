const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');
const usuario = require('./usuario');

// Registro histórico de cada ingreso de mercadería vinculado a su lote FIFO
const compra = sequelize.define('compra', {
  id_compra: {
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
  numero_lote: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  fecha_vencimiento: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  cantidad_ingresada: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  unidad_base: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  observacion: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  fecha_compra: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'compras',
  timestamps: false,
});

producto.hasMany(compra, { foreignKey: 'id_producto' });
compra.belongsTo(producto, { foreignKey: 'id_producto' });
usuario.hasMany(compra, { foreignKey: 'id_usuario' });
compra.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = compra;