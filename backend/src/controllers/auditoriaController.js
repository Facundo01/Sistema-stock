const Auditoria = require('../models/auditoria');
const usuario = require('../models/usuario');

// Helper reutilizable desde otros controladores para guardar un evento de auditoría
// sin interrumpir la operación principal si ocurre un error menor de log.
exports.registrarAuditoria = async ({ req, accion, modulo, detalle }) => {
  try {
    const idUsuario = req?.usuario?.id_usuario || req?.usuario?.id || null;
    const rolUsuario = req?.usuario?.rol || 'desconocido';

    let nombreUsuario = req?.usuario?.nombre || req?.usuario?.email || null;
    if (!nombreUsuario && idUsuario) {
      const u = await usuario.findByPk(idUsuario, { attributes: ['name', 'surname', 'email'] });
      if (u) {
        nombreUsuario = `${u.name} ${u.surname}`.trim();
      }
    }

    await Auditoria.create({
      id_usuario: idUsuario,
      rol_usuario: rolUsuario,
      nombre_usuario: nombreUsuario || 'Usuario del sistema',
      accion,
      modulo,
      detalle
    });
  } catch (error) {
    console.error('Error al registrar evento en auditoría:', error);
  }
};

// Endpoint GET /api/auditoria: devuelve el historial de auditoría ordenado del más reciente al más antiguo
exports.obtenerAuditorias = async (req, res) => {
  try {
    const registros = await Auditoria.findAll({
      include: [
        { model: usuario, attributes: ['name', 'surname', 'email', 'rol'] }
      ],
      order: [['fecha_evento', 'DESC'], ['createdAt', 'DESC']]
    });
    return res.status(200).json(registros);
  } catch (error) {
    console.error('Error al obtener auditorías:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al consultar auditoría.' });
  }
};