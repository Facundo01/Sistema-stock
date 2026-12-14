const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const usuario = require('./usuario');

// Bitácora transversal categorizada para separar bajas críticas de cambios de perfil o movimientos de stock
const auditoria = sequelize.define('auditoria', {
  id_auditoria: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  rol_usuario: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nombre_usuario: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  categoria: {
    type: DataTypes.STRING, // 'USUARIOS_SEGURIDAD' | 'PACIENTES_CLINICA' | 'INVENTARIO_FIFO' | 'COCINA_MENUS' | 'REPORTES'
    allowNull: false,
    defaultValue: 'GENERAL',
  },
  accion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  modulo: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  detalle: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  fecha_evento: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'auditorias',
  timestamps: false,
});

auditoria.belongsTo(usuario, { foreignKey: 'id_usuario', constraints: false });

module.exports = auditoria;