const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const paciente = require('./paciente');
const usuario = require('./usuario');

// Menús diarios por paciente y turno armados por el nutricionista y despachados por cocina
const menu = sequelize.define('menu', {
  id_menu: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_paciente: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: paciente, key: 'id_paciente' },
  },
  id_nutricionista: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  id_cocinero_despacho: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  fecha_menu: {
    type: DataTypes.DATEONLY,
    allowNull: true, // Evita fallo de ALTER TABLE en Supabase cuando ya existen menús previos
    defaultValue: DataTypes.NOW,
  },
  turno_comida: {
    type: DataTypes.ENUM('DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA', 'COLACION'),
    allowNull: true,
    defaultValue: 'ALMUERZO',
  },
  nombre_menu: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  descripcion_dieta: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  estado: {
    type: DataTypes.ENUM('PENDIENTE', 'DESPACHADO', 'CANCELADO'),
    allowNull: true,
    defaultValue: 'PENDIENTE',
  },
  hora_despacho: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  observacion_cocina: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'menus',
  timestamps: true,
});

paciente.hasMany(menu, { foreignKey: 'id_paciente' });
menu.belongsTo(paciente, { foreignKey: 'id_paciente' });
menu.belongsTo(usuario, { as: 'nutricionista', foreignKey: 'id_nutricionista', constraints: false });
menu.belongsTo(usuario, { as: 'cocinero', foreignKey: 'id_cocinero_despacho', constraints: false });

module.exports = menu;