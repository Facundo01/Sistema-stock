const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const producto = require('./producto');
const usuario = require('./usuario');

// Registro histórico de cada ingreso de mercadería vinculado a su lote FIFO
const compra = sequelize.define('compra', {
  // Identificador único autoincremental del registro de compra o ingreso
  id_compra: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Producto ingresado en el inventario
  id_producto: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: producto, key: 'id_producto' },
  },
  // Usuario que registró el ingreso de la mercadería
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: usuario, key: 'id_usuario' },
  },
  // Código o número del lote asociado al ingreso
  numero_lote: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Fecha de vencimiento del lote ingresado (nula si el producto es fresco/natural sin vencimiento)
  fecha_vencimiento: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  // Cantidad ingresada expresada en la unidad base del producto
  cantidad_ingresada: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  // Unidad base en la que se contabiliza la cantidad ingresada
  unidad_base: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Nota adicional sobre el origen o motivo del ingreso (ej. alta inicial, reposición)
  observacion: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Fecha y hora en que se registró el ingreso
  fecha_compra: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'compras',
  timestamps: false,
});

// Asociaciones uno-a-muchos y muchos-a-uno entre compra, producto y usuario
producto.hasMany(compra, { foreignKey: 'id_producto' });
compra.belongsTo(producto, { foreignKey: 'id_producto' });
usuario.hasMany(compra, { foreignKey: 'id_usuario' });
compra.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = compra;