const auditoria = require('../models/auditoria');
const usuario = require('../models/usuario');

// Función interna reutilizable para registrar eventos categorizados en la caja negra del sistema
const registrarAuditoria = async ({ req, categoria = 'GENERAL', accion, modulo, detalle }) => {
  try {
    // Obtener datos del usuario autenticado desde el request o usar valores por defecto del sistema
    const idUsuario = req?.usuario?.id_usuario || null;
    const rolUsuario = req?.usuario?.rol || 'sistema';
    let nombreUsuario = req?.usuario?.email || 'Sistema';

    // Si hay un ID de usuario, consultar la base para armar el nombre completo con su correo
    if (idUsuario) {
      const userDB = await usuario.findByPk(idUsuario);
      if (userDB) {
        nombreUsuario = `${userDB.name} ${userDB.surname} (${userDB.email})`;
      }
    }

    // Guardar el evento de auditoría en la base de datos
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
    // Evitar romper el flujo principal si falla el registro de auditoría
    console.error('Error al registrar auditoría:', error);
  }
};

// Lista el historial de auditoría con filtro opcional por categoría (?categoria=USUARIOS_SEGURIDAD)
const obtenerAuditorias = async (req, res) => {
  try {
    const { categoria } = req.query;

    // Aplicar filtro por categoría solo si se especifica y no es "TODAS"
    const where = {};
    if (categoria && categoria !== 'TODAS') {
      where.categoria = categoria;
    }

    // Consultar los últimos 200 eventos ordenados del más reciente al más antiguo junto al usuario asociado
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