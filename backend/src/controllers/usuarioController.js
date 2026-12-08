const usuario = require('../models/usuario');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { registrarAuditoria } = require('./auditoriaController');

const SECRET_KEY = process.env.JWT_SECRET || 'secreto_super_seguro_hospital';
const ROLES_VALIDOS = ['administrador', 'supervisor', 'nutricionista', 'cocinero'];

// Registrar nuevo personal (solo Administrador; permite crear supervisor, nutricionista, cocinero o administrador)
exports.registrarusuario = async (req, res) => {
  try {
    const { name, surname, dni, email, password, rol } = req.body;

    if (!name || !surname || !email || !password || !rol) {
      return res.status(400).json({ mensaje: 'Todos los campos obligatorios deben ser completados.' });
    }

    if (!ROLES_VALIDOS.includes(rol)) {
      return res.status(400).json({ mensaje: 'El rol especificado no es válido.' });
    }

    const existeusuario = await usuario.findOne({ where: { email } });
    if (existeusuario) {
      return res.status(400).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const nuevousuario = await usuario.create({
      name,
      surname,
      dni: dni || null,
      email,
      password: passwordHash,
      rol
    });

    await registrarAuditoria({
      req,
      accion: 'CREAR_USUARIO',
      modulo: 'USUARIOS',
      detalle: `Se creó el usuario ${nuevousuario.name} ${nuevousuario.surname} (${nuevousuario.email}) con rol "${nuevousuario.rol}".`
    });

    return res.status(201).json({
      mensaje: '¡Usuario registrado con éxito!',
      usuario: {
        id_usuario: nuevousuario.id_usuario,
        name: nuevousuario.name,
        surname: nuevousuario.surname,
        email: nuevousuario.email,
        rol: nuevousuario.rol
      }
    });
  } catch (error) {
    console.error('Error al registrar usuario:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Iniciar sesión y devolver token JWT con datos básicos del usuario
exports.loginusuario = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ mensaje: 'Correo y contraseña requeridos.' });
    }

    // Se usa un nombre distinto al modelo "usuario" para evitar conflictos de alcance (TDZ)
    const usuarioEncontrado = await usuario.findOne({ where: { email } });
    if (!usuarioEncontrado) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    }

    if (usuarioEncontrado.activo === false) {
      return res.status(403).json({ mensaje: 'La cuenta de usuario se encuentra inactiva.' });
    }

    const esValida = await bcrypt.compare(password, usuarioEncontrado.password);
    if (!esValida) {
      return res.status(401).json({ mensaje: 'Contraseña incorrecta.' });
    }

    const token = jwt.sign(
      {
        id_usuario: usuarioEncontrado.id_usuario,
        email: usuarioEncontrado.email,
        rol: usuarioEncontrado.rol
      },
      SECRET_KEY,
      { expiresIn: '8h' }
    );

    return res.status(200).json({
      mensaje: '¡Login exitoso!',
      token,
      usuario: {
        id_usuario: usuarioEncontrado.id_usuario,
        name: usuarioEncontrado.name,
        surname: usuarioEncontrado.surname,
        email: usuarioEncontrado.email,
        rol: usuarioEncontrado.rol
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Obtener listado de personal sin exponer el campo password
exports.obtenerusuarios = async (req, res) => {
  try {
    const usuarios = await usuario.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(usuarios);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Eliminar usuario: bloquea eliminar administradores o eliminarse a sí mismo
exports.eliminarusuario = async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioEncontrado = await usuario.findByPk(id);

    if (!usuarioEncontrado) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    }

    const idSolicitante = req.usuario?.id_usuario;
    if (idSolicitante && Number(id) === Number(idSolicitante)) {
      return res.status(400).json({ mensaje: 'No podés eliminar tu propio usuario.' });
    }

    if (usuarioEncontrado.rol === 'administrador') {
      return res.status(403).json({ mensaje: 'No se permite eliminar a un usuario administrador.' });
    }

    const datosEliminados = `${usuarioEncontrado.name} ${usuarioEncontrado.surname} (${usuarioEncontrado.email}, rol ${usuarioEncontrado.rol})`;
    await usuarioEncontrado.destroy();

    await registrarAuditoria({
      req,
      accion: 'ELIMINAR_USUARIO',
      modulo: 'USUARIOS',
      detalle: `Se eliminó el usuario ${datosEliminados}.`
    });

    return res.status(200).json({ mensaje: '¡Usuario eliminado con éxito!' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};

// Restablecer contraseña de un usuario (solo Administrador)
exports.resetearPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { nuevaPassword } = req.body;

    if (!nuevaPassword || nuevaPassword.length < 4) {
      return res.status(400).json({ mensaje: 'La nueva contraseña debe tener al menos 4 caracteres.' });
    }

    const usuarioEncontrado = await usuario.findByPk(id);
    if (!usuarioEncontrado) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    usuarioEncontrado.password = await bcrypt.hash(nuevaPassword, salt);
    await usuarioEncontrado.save();

    await registrarAuditoria({
      req,
      accion: 'RESET_PASSWORD',
      modulo: 'USUARIOS',
      detalle: `Se restableció la contraseña de ${usuarioEncontrado.name} ${usuarioEncontrado.surname} (${usuarioEncontrado.email}).`
    });

    return res.status(200).json({
      mensaje: `¡Contraseña restablecida con éxito para ${usuarioEncontrado.name} ${usuarioEncontrado.surname}!`
    });
  } catch (error) {
    console.error('Error al resetear contraseña:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al cambiar la contraseña.' });
  }
};