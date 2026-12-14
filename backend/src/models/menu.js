const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const paciente = require('./paciente');
const usuario = require('./usuario');

// Menús diarios por paciente y turno armados por el nutricionista y despachados por cocina
const menu = sequelize.define('menu', {
  // Identificador único autoincremental del menú
  id_menu: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // Paciente al que se le asigna el menú (puede ser nulo en menús genéricos o previos)
  id_paciente: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: paciente, key: 'id_paciente' },
  },
  // Usuario nutricionista que prescribió o elaboró el menú
  id_nutricionista: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Usuario de cocina que confirmó el despacho del menú
  id_cocinero_despacho: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Fecha programada del menú
  fecha_menu: {
    type: DataTypes.DATEONLY,
    allowNull: true, // Evita fallo de ALTER TABLE en Supabase cuando ya existen menús previos
    defaultValue: DataTypes.NOW,
  },
  // Turno de alimentación al que corresponde el menú
  turno_comida: {
    type: DataTypes.ENUM('DESAYUNO', 'ALMUERZO', 'MERIENDA', 'CENA', 'COLACION'),
    allowNull: true,
    defaultValue: 'ALMUERZO',
  },
  // Nombre o título identificatorio del menú
  nombre_menu: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Indicaciones dietéticas o composición general del menú
  descripcion_dieta: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Estado operativo del menú dentro del circuito de cocina
  estado: {
    type: DataTypes.ENUM('PENDIENTE', 'DESPACHADO', 'CANCELADO'),
    allowNull: true,
    defaultValue: 'PENDIENTE',
  },
  // Marca de tiempo en que cocina marcó el menú como despachado
  hora_despacho: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  // Aclaraciones o novedades registradas por cocina al preparar o despachar
  observacion_cocina: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'menus',
  timestamps: true,
});

// Asociaciones del menú con el paciente y con los usuarios nutricionista y cocinero
paciente.hasMany(menu, { foreignKey: 'id_paciente' });
menu.belongsTo(paciente, { foreignKey: 'id_paciente' });
menu.belongsTo(usuario, { as: 'nutricionista', foreignKey: 'id_nutricionista', constraints: false });
menu.belongsTo(usuario, { as: 'cocinero', foreignKey: 'id_cocinero_despacho', constraints: false });

module.exports = menu;