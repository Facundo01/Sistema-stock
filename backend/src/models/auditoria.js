const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const usuario = require('./usuario');

// Bitácora transversal categorizada para separar bajas críticas de cambios de perfil o movimientos de stock
const auditoria = sequelize.define('auditoria', {
  // Identificador único autoincremental de cada evento auditado
  id_auditoria: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  // ID del usuario que ejecutó la acción 
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Rol del usuario al momento del evento
  rol_usuario: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Nombre legible del usuario registrado en el momento de la acción
  nombre_usuario: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Clasificación funcional del evento para filtrar registros en la bitácora
  categoria: {
    type: DataTypes.STRING, // 'USUARIOS_SEGURIDAD' | 'PACIENTES_CLINICA' | 'INVENTARIO_FIFO' | 'COCINA_MENUS' | 'REPORTES'
    allowNull: false,
    defaultValue: 'GENERAL',
  },
  // Código o nombre de la operación realizada
  accion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Módulo del sistema donde se originó el evento
  modulo: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // Descripción detallada de la operación y los datos involucrados
  detalle: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  // Marca de tiempo en que ocurrió el evento
  fecha_evento: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'auditorias',
  timestamps: false,
});

// Relación con usuario sin restricción de clave foránea estricta para conservar el historial histórico
auditoria.belongsTo(usuario, { foreignKey: 'id_usuario', constraints: false });

module.exports = auditoria;