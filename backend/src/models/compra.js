const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Producto = require('./producto');
const usuario = require('./usuario');

// Modelo Sequelize para registrar cada compra o ingreso de stock al inventario.
// Permite construir el historial de compras y el resumen mensual por producto/unidad.
const Compra = sequelize.define(
  'Compra',
  {
    id_compra: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_producto: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    cantidad_ingresada: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    unidad_base: {
      type: DataTypes.STRING,
      allowNull: false
    },
    stock_minimo_aplicado: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0
    },
    observacion: {
      type: DataTypes.STRING,
      allowNull: true
    },
    fecha_compra: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'compras',
    timestamps: true
  }
);

// Asociaciones para traer datos del producto y del usuario que registró el ingreso
Compra.belongsTo(Producto, { foreignKey: 'id_producto', constraints: false });
Producto.hasMany(Compra, { foreignKey: 'id_producto', constraints: false });

Compra.belongsTo(usuario, { foreignKey: 'id_usuario', targetKey: 'id_usuario', constraints: false });
usuario.hasMany(Compra, { foreignKey: 'id_usuario', constraints: false });

module.exports = Compra;