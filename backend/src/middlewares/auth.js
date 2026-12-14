const jwt = require('jsonwebtoken');

// Clave secreta compartida para firmar y validar tokens JWT
const SECRET_KEY = process.env.JWT_SECRET || 'secreto_super_seguro_hospital';

// Middleware que verifica el encabezado "Authorization: Bearer <token>"
// y adjunta los datos decodificados del usuario en req.usuario.
const verificarToken = (req, res, next) => {
  // Extraer el token JWT desde el esquema Bearer del encabezado Authorization
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  // Rechazar si no se envía token en la petición
  if (!token) {
    return res.status(401).json({ mensaje: 'Acceso denegado: No se proporcionó un token.' });
  }

  try {
    // Validar firma y expiración del token y normalizar el identificador de usuario
    const decoded = jwt.verify(token, SECRET_KEY);
    req.usuario = {
      ...decoded,
      id_usuario: decoded.id_usuario || decoded.id,
      id: decoded.id_usuario || decoded.id
    };
    return next();
  } catch (error) {
    // Responder con 403 si el token está mal formado, alterado o vencido
    return res.status(403).json({ mensaje: 'Token inválido o expirado.' });
  }
};

// Middleware de autorización por rol: permite el paso solo si req.usuario.rol
// está incluido en la lista de roles habilitados para la ruta.
const permitirRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    // Verificar que exista usuario autenticado y que su rol esté autorizado
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        mensaje: `Acceso restringido. Requiere rol: ${rolesPermitidos.join(' o ')}.`
      });
    }
    return next();
  };
};

module.exports = { verificarToken, permitirRoles };