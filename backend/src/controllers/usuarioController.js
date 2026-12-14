const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const usuario = require('../models/usuario');
const { registrarAuditoria } = require('./auditoriaController');

// Login con verificación de estado activo y aviso si tiene clave temporal pendiente de cambio
const loginUsuario = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario por email normalizado en minúsculas y sin espacios extra
    const user = await usuario.findOne({ where: { email: (email || '').trim().toLowerCase() } });

    // Rechazar si el usuario no existe o su cuenta está desactivada
    if (!user || !user.activo) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas o usuario inactivo.' });
    }

    // Verificar contraseña contra el hash almacenado
    const passwordValido = await bcrypt.compare(password, user.password);
    if (!passwordValido) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas.' });
    }

    // Generar JWT con vencimiento de 8 horas
    const token = jwt.sign(
      { id_usuario: user.id_usuario, email: user.email, rol: user.rol },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Responder con el token y los datos de perfil sin exponer la contraseña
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
    // Consultar usuario por ID omitiendo el campo password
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

    // Registrar cada campo modificado para incluirlo en la auditoría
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

    // Auditar la edición del perfil propio
    await registrarAuditoria({
      req,
      categoria: 'USUARIOS_SEGURIDAD',
      accion: 'EDITAR_PERFIL_PROPIO',
      modulo: 'MI_CUENTA',
      detalle: `Editó sus propios datos de perfil (${cambios.length > 0 ? cambios.join(', ') : 'color de avatar'}).`,
    });

    // Quitar password antes de devolver el objeto actualizado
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

    // Validar longitud mínima de la nueva contraseña
    if (!password_actual || !password_nueva || password_nueva.length < 4) {
      return res.status(400).json({
        mensaje: 'Debes ingresar tu contraseña actual (o temporal) y una nueva de al menos 4 caracteres.',
      });
    }

    const user = await usuario.findByPk(req.usuario.id_usuario);
    if (!user) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    // Confirmar que la contraseña actual coincida con la guardada
    const coincide = await bcrypt.compare(password_actual, user.password);
    if (!coincide) {
      return res.status(401).json({ mensaje: 'La contraseña actual ingresada es incorrecta.' });
    }

    // Hashear nueva clave y limpiar el flag de cambio obligatorio
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password_nueva, salt);
    user.debe_cambiar_password = false;
    await user.save();

    // Auditar el cambio de contraseña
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

    // Filtrar por coincidencia parcial en nombre, apellido, DNI o email
    if (buscar && buscar.trim()) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${buscar.trim()}%` } },
        { surname: { [Op.iLike]: `%${buscar.trim()}%` } },
        { dni: { [Op.iLike]: `%${buscar.trim()}%` } },
        { email: { [Op.iLike]: `%${buscar.trim()}%` } },
      ];
    }

    // Listar usuarios ordenados por ID sin incluir la contraseña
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

    // Validar campos obligatorios para alta de cuenta
    if (!name || !surname || !email || !password || !rol) {
      return res.status(400).json({ mensaje: 'Nombre, apellido, email, contraseña y rol son obligatorios.' });
    }

    // Hashear contraseña inicial y marcar que debe cambiarla en el primer ingreso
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

    // Registrar creación de usuario en auditoría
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

    // Evitar que el administrador modifique su propio rol o se desactive a sí mismo desde este endpoint
    if (rol && Number(id) !== req.usuario.id_usuario) objetivo.rol = rol;
    if (activo !== undefined && Number(id) !== req.usuario.id_usuario) objetivo.activo = Boolean(activo);

    await objetivo.save();

    // Auditar la edición realizada por el administrador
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

    // Exigir contraseña temporal mínima
    if (!password_temporal || password_temporal.length < 3) {
      return res.status(400).json({ mensaje: 'Debes indicar una contraseña temporal válida (mínimo 3 caracteres).' });
    }

    const objetivo = await usuario.findByPk(id);
    if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    // Guardar nueva clave hasheada y forzar cambio al próximo inicio de sesión
    const salt = await bcrypt.genSalt(10);
    objetivo.password = await bcrypt.hash(password_temporal, salt);
    objetivo.debe_cambiar_password = true;
    await objetivo.save();

    // Auditar el reseteo de contraseña temporal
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

    // Impedir que el usuario elimine su propia cuenta
    if (Number(id) === req.usuario.id_usuario) {
      return res.status(403).json({ mensaje: 'No podés eliminar tu propia cuenta.' });
    }

    const objetivo = await usuario.findByPk(id);
    if (!objetivo) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });

    // Proteger cuentas con rol administrador
    if (objetivo.rol === 'administrador') {
      return res.status(403).json({ mensaje: 'No se puede eliminar a otro administrador.' });
    }

    const info = `${objetivo.name} ${objetivo.surname} (${objetivo.email})`;
    await objetivo.destroy();

    // Auditar la eliminación de la cuenta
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