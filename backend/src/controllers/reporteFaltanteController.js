const ReporteFaltante = require('../models/reporteFaltante');
const usuario = require('../models/usuario');
const { registrarAuditoria } = require('./auditoriaController');

// Crear reporte de faltante (Cocinero / Supervisor / Administrador)
exports.crearReporte = async (req, res) => {
  try {
    // Obtener el ID del usuario autenticado desde el token decodificado
    const idusuario = req.usuario?.id_usuario || req.usuario?.id;
    const { producto_solicitado, cantidad_necesaria, urgencia, observacion } = req.body;

    // Exigir al menos el nombre o referencia del producto faltante
    if (!producto_solicitado) {
      return res.status(400).json({ mensaje: 'Debes indicar qué producto falta o necesitas.' });
    }

    // Guardar el reporte aplicando valores por defecto si no se envían campos opcionales
    const nuevoReporte = await ReporteFaltante.create({
      id_usuario: idusuario,
      producto_solicitado,
      cantidad_necesaria: cantidad_necesaria || 'A criterio',
      urgencia: urgencia || 'Normal',
      observacion: observacion || ''
    });

    return res.status(201).json({
      mensaje: '¡Reporte de faltante enviado al Administrador!',
      reporte: nuevoReporte
    });
  } catch (error) {
    console.error('Error al crear reporte de faltante:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Obtener reportes pendientes
exports.obtenerReportes = async (req, res) => {
  try {
    // Buscar solo reportes aún no resueltos junto con los datos del usuario que reportó
    const reportes = await ReporteFaltante.findAll({
      where: { resuelto: false },
      include: [
        {
          model: usuario,
          attributes: ['name', 'surname', 'rol']
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(reportes);
  } catch (error) {
    console.error('Error al obtener reportes:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Marcar reporte como resuelto (Administrador y Supervisor) y auditar
exports.resolverReporte = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar el reporte por su clave primaria antes de actualizarlo
    const reporte = await ReporteFaltante.findByPk(id);

    if (!reporte) {
      return res.status(404).json({ mensaje: 'Reporte no encontrado.' });
    }

    // Marcar el reporte como resuelto para que deje de listarse como pendiente
    reporte.resuelto = true;
    await reporte.save();

    // Registrar el cierre del reporte en la auditoría del sistema
    await registrarAuditoria({
      req,
      accion: 'RESOLVER_REPORTE',
      modulo: 'REPORTES',
      detalle: `Se marcó como resuelto el reporte de faltante de "${reporte.producto_solicitado}" (Cantidad: ${reporte.cantidad_necesaria}, Urgencia: ${reporte.urgencia}).`
    });

    return res.status(200).json({ mensaje: '¡Reporte marcado como resuelto!' });
  } catch (error) {
    console.error('Error al resolver reporte:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};