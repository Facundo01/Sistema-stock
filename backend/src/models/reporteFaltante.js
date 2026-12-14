const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const usuario = require('./usuario');

// Registro de faltantes de insumos reportados por usuarios para reposición o seguimiento
const ReporteFaltante = sequelize.define('ReporteFaltante', {
  // Identificador único autoincremental del reporte de faltante
  id_reporte: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // Usuario que generó el reporte de faltante
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: usuario,
      key: 'id_usuario'
    },
    onDelete: 'CASCADE'
  },
  // Nombre o descripción del producto faltante solicitado
  producto_solicitado: {
    type: DataTypes.STRING,
    allowNull: false
  },
  // Cantidad estimada o requerida del insumo (opcional)
  cantidad_necesaria: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Nivel de prioridad del faltante (por defecto 'Normal')
  urgencia: {
    type: DataTypes.STRING,
    defaultValue: 'Normal'
  },
  // Detalles o contexto adicional sobre el faltante (opcional)
  observacion: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  // Indica si el faltante ya fue atendido o resuelto
  resuelto: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'reportes_faltantes',
  timestamps: true
});

// Relación uno-a-muchos con borrado en cascada al eliminar el usuario reportante
usuario.hasMany(ReporteFaltante, { foreignKey: 'id_usuario', onDelete: 'CASCADE' });
ReporteFaltante.belongsTo(usuario, { foreignKey: 'id_usuario' });

module.exports = ReporteFaltante;