const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const usuario = require('../models/usuario');
const { registrarAuditoria } = require('./auditoriaController');

// Login con verificación de estado activo y aviso si tiene clave temporal pendiente de cambio
const loginUsuario = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await usuario.findOne({ where: { email: (email || '').trim().toLowerCase() } });

    if (!user || !user.activo) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas o usuario inactivo.' });
    }

    const passwordValido = await bcrypt.compare(password, user.password);
    if (!passwordValido) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas.' });
    }

    const token = jwt.sign(
      { id_usuario: user.id_usuario, email: user.email, rol: user.rol },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      usuario: {
        id_usuario: user.id_usuario,
        name: user.name,
        surname: user.surname,
        dni: user.dni,
        celular: user.celular,
        matricula: user.matricula,
        email: user.email,
        rol: user.rol,
        avatar_color: user.avatar_color,
        debe_cambiar_password: user.debe_cambiar_password,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ mensaje: 'Error interno al iniciar sesión.' });
  }
};

// Devuelve los datos frescos del perfil del usuario autenticado
const obtenerMiPerfil = async (req, res) => {
  try {
    const user = await usuario.findByPk(req.usuario.id_usuario, {
      attributes: { exclude: ['password'] },
    });
    if (!user) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener tu perfil.' });
  }
};

// Permite a cualquier usuario editar su propia cuenta (nombre, apellido, DNI, celular, matrícula, color)
const actualizarMiPerfil = async (req, res) => {
  try {
    const user = await usuario.findByPk(req.usuario.id_usuario);
    if (!user) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    const { name, surname, dni, celular, matricula, avatar_color } = req.body;
    const cambios = [];

    if (name && name.trim() !== user.name) {
      cambios.push(`Nombre: "${user.name}" -> "${name.trim()}"`);
      user.name = name.trim();
    }
    if (surname && surname.trim() !== user.surname) {
      cambios.push(`Apellido: "${user.surname}" -> "${surname.trim()}"`);
      user.surname = surname.trim();
    }
    if (dni !== undefined && dni !== user.dni) {
      cambios.push(`DNI actualizado`);
      user.dni = dni ? dni.trim() : null;
    }
    if (celular !== undefined && celular !== user.celular) {
      cambios.push(`Celular: "${user.celular || '-'}" -> "${celular || '-'}"`);
      user.celular = celular ? celular.trim() : null;
    }
    if (matricula !== undefined && matricula !== user.matricula) {
      cambios.push(`Matrícula: "${matricula}"`);
      user.matricula = matricula ? matricula.trim() : null;
    }
    if (avatar_color) {
      user.avatar_color = avatar_color;
    }

    await user.save();

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'EDITAR_PERFIL_PROPIO',
      modulo: 'MI_CUENTA',
      detalle: `Editó sus propios datos de perfil (${cambios.length > 0 ? cambios.join(', ') : 'color de avatar'}).`,
    });

    const userSinClave = user.toJSON();
    delete userSinClave.password;
    res.json({ mensaje: 'Perfil actualizado correctamente.', usuario: userSinClave });
  } catch (error) {
    console.error('Error al actualizar perfil propio:', error);
    res.status(400).json({ mensaje: 'No se pudo actualizar el perfil (verificá que el DNI no esté duplicado).' });
  }
};

// Permite a cualquier usuario cambiar su propia contraseña (verificando su contraseña actual o temporal)
const cambiarMiPassword = async (req, res) => {
  try {
    const { password_actual, password_nueva } = req.body;
    if (!password_actual || !password_nueva || password_nueva.length < 4) {
      return res.status(400).json({
        mensaje: 'Debes ingresar tu contraseña actual (o temporal) y una nueva de al menos 4 caracteres.',
      });
    }

    const user = await usuario.findByPk(req.usuario.id_usuario);
    if (!user) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    const coincide = await bcrypt.compare(password_actual, user.password);
    if (!coincide) {
      return res.status(401).json({ mensaje: 'La contraseña actual ingresada es incorrecta.' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password_nueva, salt);
    user.debe_cambiar_password = false;
    await user.save();

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'CAMBIO_PASSWORD_PROPIO',
      modulo: 'MI_CUENTA',
      detalle: `El usuario ${user.name} ${user.surname} (${user.email}) cambió su contraseña personal.`,
    });

    res.json({ mensaje: 'Contraseña actualizada con éxito.' });
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ mensaje: 'Error al actualizar la contraseña.' });
  }
};

// Admin lista usuarios con buscador opcional (?buscar=...)
const obtenerUsuarios = async (req, res) => {
  try {
    const { buscar } = req.query;
    const where = {};
    if (buscar && buscar.trim()) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${buscar.trim()}%` } },
        { surname: { [Op.iLike]: `%${buscar.trim()}%` } },
        { dni: { [Op.iLike]: `%${buscar.trim()}%` } },
        { email: { [Op.iLike]: `%${buscar.trim()}%` } },
      ];
    }

    const lista = await usuario.findAll({
      where,
      attributes: { exclude: ['password'] },
      order: [['id_usuario', 'ASC']],
    });
    res.json(lista);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al listar los usuarios.' });
  }
};

// Admin registra un usuario nuevo
const registrarUsuario = async (req, res) => {
  try {
    const { name, surname, dni, celular, matricula, email, password, rol } = req.body;
    if (!name || !surname || !email || !password || !rol) {
      return res.status(400).json({ mensaje: 'Nombre, apellido, email, contraseña y rol son obligatorios.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const nuevo = await usuario.create({
      name: name.trim(),
      surname: surname.trim(),
      dni: dni ? dni.trim() : null,
      celular: celular ? celular.trim() : null,
      matricula: matricula ? matricula.trim() : null,
      email: email.trim().toLowerCase(),
      password: passwordHash,
      rol,
      debe_cambiar_password: true,
      activo: true,
    });

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'CREAR_USUARIO',
      modulo: 'USUARIOS',
      detalle: `Creó la cuenta de ${nuevo.name} ${nuevo.surname} (${nuevo.email}) con rol "${nuevo.rol}".`,
    });

    const sinClave = nuevo.toJSON();
    delete sinClave.password;
    res.status(201).json({ mensaje: 'Usuario creado con éxito.', usuario: sinClave });
  } catch (error) {
    console.error('Error al registrar usuario:', error);
    res.status(400).json({ mensaje: 'No se pudo crear el usuario (verificá email o DNI duplicado).' });
  }
};

// Admin edita datos personales, DNI, celular o rol de cualquier usuario
const editarUsuarioPorAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const objetivo = await usuario.findByPk(id);
    if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    const { name, surname, dni, celular, matricula, email, rol, activo } = req.body;
    if (name) objetivo.name = name.trim();
    if (surname) objetivo.surname = surname.trim();
    if (dni !== undefined) objetivo.dni = dni ? dni.trim() : null;
    if (celular !== undefined) objetivo.celular = celular ? celular.trim() : null;
    if (matricula !== undefined) objetivo.matricula = matricula ? matricula.trim() : null;
    if (email) objetivo.email = email.trim().toLowerCase();
    if (rol && Number(id) !== req.usuario.id_usuario) objetivo.rol = rol;
    if (activo !== undefined && Number(id) !== req.usuario.id_usuario) objetivo.activo = Boolean(activo);

    await objetivo.save();

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'ADMIN_EDITAR_USUARIO',
      modulo: 'USUARIOS',
      detalle: `Administrador editó datos de ${objetivo.name} ${objetivo.surname} (ID ${objetivo.id_usuario}, rol: ${objetivo.rol}).`,
    });

    const sinClave = objetivo.toJSON();
    delete sinClave.password;
    res.json({ mensaje: 'Usuario actualizado por el administrador.', usuario: sinClave });
  } catch (error) {
    console.error('Error al editar usuario:', error);
    res.status(400).json({ mensaje: 'Error al actualizar el usuario.' });
  }
};

// Admin asigna contraseña temporal cuando un usuario olvida su clave
const resetearPasswordTemporal = async (req, res) => {
  try {
    const { id } = req.params;
    const { password_temporal } = req.body;
    if (!password_temporal || password_temporal.length < 3) {
      return res.status(400).json({ mensaje: 'Debes indicar una contraseña temporal válida (mínimo 3 caracteres).' });
    }

    const objetivo = await usuario.findByPk(id);
    if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    const salt = await bcrypt.genSalt(10);
    objetivo.password = await bcrypt.hash(password_temporal, salt);
    objetivo.debe_cambiar_password = true;
    await objetivo.save();

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'RESET_PASSWORD_TEMPORAL',
      modulo: 'USUARIOS',
      detalle: `Asignó contraseña temporal a ${objetivo.name} ${objetivo.surname} (${objetivo.email}).`,
    });

    res.json({
      mensaje: `Contraseña temporal asignada a ${objetivo.name} ${objetivo.surname}. Se le pedirá cambiarla al ingresar.`,
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al asignar la contraseña temporal.' });
  }
};

// Admin elimina un usuario (protegiendo administradores y auto-eliminación)
const eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    if (Number(id) === req.usuario.id_usuario) {
      return res.status(403).json({ mensaje: 'No podés eliminar tu propia cuenta.' });
    }

    const objetivo = await usuario.findByPk(id);
    if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    if (objetivo.rol === 'administrador') {
      return res.status(403).json({ mensaje: 'No se puede eliminar a otro administrador.' });
    }

    const info = `${objetivo.name} ${objetivo.surname} (${objetivo.email})`;
    await objetivo.destroy();

    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'ELIMINAR_USUARIO',
      modulo: 'USUARIOS',
      detalle: `Eliminó la cuenta del usuario ${info}.`,
    });

    res.json({ mensaje: `Usuario ${info} eliminado correctamente.` });
  } catch (error) {
    res.status(500).json({ mensaje: 'No se pudo eliminar el usuario.' });
  }
};

module.exports = {
  loginUsuario,
  obtenerMiPerfil,
  actualizarMiPerfil,
  cambiarMiPassword,
  obtenerUsuarios,
  registrarUsuario,
  editarUsuarioPorAdmin,
  resetearPasswordTemporal,
  eliminarUsuario,
};