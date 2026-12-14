const auditoria = require('../models/auditoria');
const usuario = require('../models/usuario');

// Función interna reutilizable para registrar eventos categorizados en la caja negra del sistema
const registrarAuditoria = async ({ req, categoria = 'GENERAL', accion, modulo, detalle }) => {
  try {
    const idUsuario = req?.usuario?.id_usuario || null;
    const rolUsuario = req?.usuario?.rol || 'sistema';
    let nombreUsuario = req?.usuario?.email || 'Sistema';

    if (idUsuario) {
      const userDB = await usuario.findByPk(idUsuario);
      if (userDB) {
        nombreUsuario = `${userDB.name} ${userDB.surname} (${userDB.email})`;
      }
    }

    await auditoria.create({
      id_usuario: idUsuario,
      rol_usuario: rolUsuario,
      nombre_usuario: nombreUsuario,
      categoria,
      accion,
      modulo,
      detalle,
    });
  } catch (error) {
    console.error('Error al registrar auditoría:', error);
  }
};

// Lista el historial de auditoría con filtro opcional por categoría (?categoria=USUARIOS_SEGURIDAD)
const obtenerAuditorias = async (req, res) => {
  try {
    const { categoria } = req.query;
    const where = {};
    if (categoria && categoria !== 'TODAS') {
      where.categoria = categoria;
    }

    const registros = await auditoria.findAll({
      where,
      include: [
        {
          model: usuario,
          attributes: ['id_usuario', 'name', 'surname', 'email', 'rol', 'activo'],
        },
      ],
      order: [['fecha_evento', 'DESC']],
      limit: 200,
    });

    res.json(registros);
  } catch (error) {
    console.error('Error al obtener auditorías:', error);
    res.status(500).json({ mensaje: 'Error al consultar el historial de auditoría.' });
  }
};

module.exports = {
  registrarAuditoria,
  obtenerAuditorias,
};