const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const usuario = require('./usuario');

// Modelo Sequelize que registra la bitácora o auditoría de cambios
// realizados por administradores, supervisores u otros roles en el sistema.
const Auditoria = sequelize.define(
  'Auditoria',
  {
    // Clave primaria autoincremental del registro de auditoría
    id_auditoria: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    // ID del usuario que ejecutó la acción
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    // Rol del usuario al momento de realizar la acción
    rol_usuario: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Nombre visible de quien realizó el cambio
    nombre_usuario: {
      type: DataTypes.STRING,
      allowNull: true
    },
    // Tipo de acción ejecutada (ej. CREAR_PACIENTE, ELIMINAR_PRODUCTO, etc.)
    accion: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Módulo o entidad afectada (ej. PACIENTES, PRODUCTOS, USUARIOS, REPORTES)
    modulo: {
      type: DataTypes.STRING,
      allowNull: false
    },
    // Descripción legible del cambio realizado
    detalle: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    // Fecha y hora del evento
    fecha_evento: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'auditorias',
    timestamps: true
  }
);

// Asociación opcional con Usuario para consultar datos actuales si existen
Auditoria.belongsTo(usuario, { foreignKey: 'id_usuario', targetKey: 'id_usuario', constraints: false });
usuario.hasMany(Auditoria, { foreignKey: 'id_usuario', constraints: false });

module.exports = Auditoria;