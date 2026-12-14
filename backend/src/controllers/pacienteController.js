const { Op } = require('sequelize');
const paciente = require('../models/paciente');
const historialPaciente = require('../models/historialPaciente');
const menu = require('../models/menu');
const usuario = require('../models/usuario');
const { registrarAuditoria } = require('./auditoriaController');

// Lista pacientes activos (o todos si ?incluir_altas=true) con búsqueda por nombre, DNI, patología o habitación
const obtenerPacientes = async (req, res) => {
  try {
    const { buscar, incluir_altas } = req.query;
    const where = {};

    if (incluir_altas !== 'true') {
      where.activo = true;
    }

    if (buscar && buscar.trim()) {
      where[Op.or] = [
        { nombre: { [Op.iLike]: `%${buscar.trim()}%` } },
        { apellido: { [Op.iLike]: `%${buscar.trim()}%` } },
        { dni: { [Op.iLike]: `%${buscar.trim()}%` } },
        { patologia: { [Op.iLike]: `%${buscar.trim()}%` } },
        { habitacion: { [Op.iLike]: `%${buscar.trim()}%` } },
        { acompanante: { [Op.iLike]: `%${buscar.trim()}%` } },
      ];
    }

    const pacientes = await paciente.findAll({
      where,
      order: [
        ['activo', 'DESC'],
        ['habitacion', 'ASC'],
        ['cama', 'ASC'],
      ],
    });

    res.json(pacientes);
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    res.status(500).json({ mensaje: 'Error al consultar el censo de pacientes.' });
  }
};

// Registra ingreso de paciente junto con los datos completos de su acompañante y abre su historial médico
const crearPaciente = async (req, res) => {
  try {
    const {
      nombre,
      apellido,
      dni,
      celular,
      patologia,
      observaciones,
      habitacion,
      cama,
      acompanante,
      acompanante_dni,
      acompanante_celular,
      acompanante_parentesco,
    } = req.body;

    if (!nombre || !apellido || !dni || !patologia || !habitacion || !cama) {
      return res.status(400).json({
        mensaje: 'Nombre, apellido, DNI, patología, habitación y cama son obligatorios.',
      });
    }

    const nuevo = await paciente.create({
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      dni: dni.trim(),
      celular: celular || null,
      patologia: patologia.trim(),
      observaciones: observaciones || '',
      habitacion: habitacion.trim(),
      cama: cama.trim(),
      acompanante: acompanante || null,
      acompanante_dni: acompanante_dni || null,
      acompanante_celular: acompanante_celular || null,
      acompanante_parentesco: acompanante_parentesco || null,
      activo: true,
    });

    const detalleAcomp = acompanante
      ? ` | Acompañante: ${acompanante} (DNI: ${acompanante_dni || 'S/D'}, Tel: ${acompanante_celular || 'S/D'}, ${acompanante_parentesco || 'Familiar'})`
      : ' | Sin acompañante registrado';

    await historialPaciente.create({
      id_paciente: nuevo.id_paciente,
      id_usuario: req.usuario.id_usuario,
      tipo_evento: 'INGRESO',
      descripcion: `Ingreso a Hab. ${nuevo.habitacion} Cama ${nuevo.cama} — Patología: ${nuevo.patologia}${detalleAcomp}.`,
      datos_snapshot: nuevo.toJSON(),
    });

    await registrarAuditoria({
      req,
      categoria: 'PACIENTES_CLINICA',
      accion: 'INGRESO_PACIENTE',
      modulo: 'PACIENTES',
      detalle: `Ingresó a ${nuevo.nombre} ${nuevo.apellido} (DNI ${nuevo.dni}) en Hab. ${nuevo.habitacion} Cama ${nuevo.cama}${detalleAcomp}.`,
    });

    res.status(201).json({ mensaje: 'Paciente ingresado y registrado en historial médico.', paciente: nuevo });
  } catch (error) {
    console.error('Error al crear paciente:', error);
    res.status(500).json({ mensaje: 'Error al registrar el ingreso del paciente.' });
  }
};

// Edita datos del paciente, patología, cama o cambio de acompañante dejando traza en el historial médico
const actualizarPaciente = async (req, res) => {
  try {
    const { id } = req.params;
    const pac = await paciente.findByPk(id);
    if (!pac) {
      return res.status(404).json({ mensaje: 'Paciente no encontrado.' });
    }

    const anterior = pac.toJSON();
    const camposEditables = [
      'nombre',
      'apellido',
      'dni',
      'celular',
      'patologia',
      'observaciones',
      'habitacion',
      'cama',
      'acompanante',
      'acompanante_dni',
      'acompanante_celular',
      'acompanante_parentesco',
    ];

    camposEditables.forEach((campo) => {
      if (req.body[campo] !== undefined) {
        pac[campo] = req.body[campo];
      }
    });

    await pac.save();

    const cambioAcomp =
      anterior.acompanante !== pac.acompanante || anterior.acompanante_dni !== pac.acompanante_dni;

    await historialPaciente.create({
      id_paciente: pac.id_paciente,
      id_usuario: req.usuario.id_usuario,
      tipo_evento: cambioAcomp ? 'CAMBIO_ACOMPANANTE' : 'ACTUALIZACION_CLINICA',
      descripcion: `Actualización de ficha médica (Hab. ${pac.habitacion} Cama ${pac.cama}, Patología: ${pac.patologia})${
        pac.acompanante ? ` | Acompañante actual: ${pac.acompanante} (DNI ${pac.acompanante_dni || 'S/D'})` : ''
      }.`,
      datos_snapshot: { antes: anterior, despues: pac.toJSON() },
    });

    await registrarAuditoria({
      req,
      categoria: 'PACIENTES_CLINICA',
      accion: 'EDITAR_PACIENTE',
      modulo: 'PACIENTES',
      detalle: `Editó datos clínicos/acompañante de ${pac.nombre} ${pac.apellido} (ID ${pac.id_paciente}).`,
    });

    res.json({ mensaje: 'Datos del paciente y acompañante actualizados.', paciente: pac });
  } catch (error) {
    console.error('Error al actualizar paciente:', error);
    res.status(500).json({ mensaje: 'Error al actualizar los datos del paciente.' });
  }
};

// Alta médica (baja lógica) para conservar todo su historial médico y dietas en la base de datos
const darAltaPaciente = async (req, res) => {
  try {
    const { id } = req.params;
    const pac = await paciente.findByPk(id);
    if (!pac) {
      return res.status(404).json({ mensaje: 'Paciente no encontrado.' });
    }

    pac.activo = false;
    pac.fecha_alta = new Date();
    await pac.save();

    await historialPaciente.create({
      id_paciente: pac.id_paciente,
      id_usuario: req.usuario.id_usuario,
      tipo_evento: 'ALTA_MEDICA',
      descripcion: `Alta médica registrada para ${pac.nombre} ${pac.apellido} (Hab. ${pac.habitacion} Cama ${pac.cama}).`,
      datos_snapshot: pac.toJSON(),
    });

    await registrarAuditoria({
      req,
      categoria: 'PACIENTES_CLINICA',
      accion: 'ALTA_MEDICA_PACIENTE',
      modulo: 'PACIENTES',
      detalle: `Registró alta médica de ${pac.nombre} ${pac.apellido} (DNI ${pac.dni}).`,
    });

    res.json({ mensaje: `Alta médica registrada para ${pac.nombre} ${pac.apellido}. Su historial médico quedó archivado.` });
  } catch (error) {
    console.error('Error al dar alta médica:', error);
    res.status(500).json({ mensaje: 'Error al registrar el alta médica.' });
  }
};

// Consulta la historia médica completa de un paciente (ingresos, acompañantes, menús prescriptos y despachados)
const obtenerHistorialMedicoPaciente = async (req, res) => {
  try {
    const { id } = req.params;
    const pac = await paciente.findByPk(id, {
      include: [
        {
          model: historialPaciente,
          include: [{ model: usuario, attributes: ['name', 'surname', 'rol'] }],
        },
        {
          model: menu,
        },
      ],
      order: [[historialPaciente, 'fecha_registro', 'DESC']],
    });

    if (!pac) {
      return res.status(404).json({ mensaje: 'Paciente no encontrado.' });
    }

    res.json(pac);
  } catch (error) {
    console.error('Error al obtener historial médico:', error);
    res.status(500).json({ mensaje: 'Error al consultar el historial médico del paciente.' });
  }
};

module.exports = {
  obtenerPacientes,
  crearPaciente,
  actualizarPaciente,
  darAltaPaciente,
  obtenerHistorialMedicoPaciente,
};