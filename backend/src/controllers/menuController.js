const sequelize = require('../config/db');
const menu = require('../models/menu');
const menuIngrediente = require('../models/menuIngrediente');
const paciente = require('../models/paciente');
const producto = require('../models/producto');
const usuario = require('../models/usuario');
const consumo = require('../models/consumo');
const reporteFaltante = require('../models/reporteFaltante');
const historialPaciente = require('../models/historialPaciente');
const { convertirUnidades, descontarStockFIFO } = require('./productoController');
const { registrarAuditoria } = require('./auditoriaController');

// Lista los menús con sus ingredientes y evalúa en tiempo real si hay stock suficiente para despachar cada receta
const obtenerMenus = async (req, res) => {
  try {
    const { fecha, estado, id_paciente } = req.query;

    // Construir filtros dinámicos según los parámetros de consulta enviados
    const where = {};
    if (fecha) where.fecha_menu = fecha;
    if (estado && estado !== 'TODOS') where.estado = estado;
    if (id_paciente) where.id_paciente = id_paciente;

    // Consultar menús junto a paciente, nutricionista, cocinero y detalle de ingredientes con su producto
    const lista = await menu.findAll({
      where,
      include: [
        { model: paciente },
        { model: usuario, as: 'nutricionista', attributes: ['id_usuario', 'name', 'surname', 'matricula'] },
        { model: usuario, as: 'cocinero', attributes: ['id_usuario', 'name', 'surname'] },
        {
          model: menuIngrediente,
          as: 'ingredientes',
          include: [{ model: producto }],
        },
      ],
      order: [
        ['fecha_menu', 'DESC'],
        ['id_menu', 'DESC'],
      ],
    });

    // Enriquece cada menú verificando disponibilidad de cada ingrediente con conversión automática
    const menusConDisponibilidad = lista.map((m) => {
      const json = m.toJSON();
      const faltantes = [];

      json.ingredientes = (json.ingredientes || []).map((ing) => {
        const prod = ing.producto;
        if (!prod) return { ...ing, disponible: false, motivo_falta: 'Producto eliminado' };

        // Convertir la cantidad requerida a la unidad base del producto para comparar stock real
        const conv = convertirUnidades(ing.cantidad_ingrediente, ing.unidad_medida, prod.unidad_base);
        const requeridoBase = conv.ok ? Number(conv.valor.toFixed(4)) : Number(ing.cantidad_ingrediente);
        const stockActual = Number(prod.stock_actual);
        const alcanza = conv.ok && stockActual >= requeridoBase;

        // Registrar detalle del faltante si el stock actual no cubre lo requerido
        if (!alcanza) {
          const faltanteCantidad = conv.ok ? Number(Math.max(0, requeridoBase - stockActual).toFixed(4)) : ing.cantidad_ingrediente;
          faltantes.push({
            id_producto: prod.id_producto,
            nombre_producto: prod.nombre_producto,
            requerido: `${ing.cantidad_ingrediente} ${ing.unidad_medida}`,
            disponible: `${stockActual} ${prod.unidad_base}`,
            faltante: `${faltanteCantidad} ${prod.unidad_base}`,
          });
        }

        return {
          ...ing,
          requerido_en_base: requeridoBase,
          unidad_base_producto: prod.unidad_base,
          stock_actual_producto: stockActual,
          alcanza,
        };
      });

      json.listo_para_despachar = faltantes.length === 0;
      json.faltantes = faltantes;
      return json;
    });

    res.json(menusConDisponibilidad);
  } catch (error) {
    console.error('Error al obtener menús:', error);
    res.status(500).json({ mensaje: 'Error al consultar las prescripciones de menús.' });
  }
};

// Nutricionista crea un menú con su receta e ingredientes exactos para un paciente
const crearMenuConReceta = async (req, res) => {
  // Usar transacción para crear menú, ingredientes e historial médico de forma consistente
  const t = await sequelize.transaction();
  try {
    const {
      id_paciente,
      fecha_menu,
      turno_comida = 'ALMUERZO',
      nombre_menu,
      descripcion_dieta,
      ingredientes = [],
    } = req.body;

    // Validar paciente y nombre del menú
    if (!id_paciente || !nombre_menu) {
      await t.rollback();
      return res.status(400).json({ mensaje: 'Debes seleccionar un paciente y escribir el nombre del menú.' });
    }

    // Exigir al menos un ingrediente en la receta
    if (!Array.isArray(ingredientes) || ingredientes.length === 0) {
      await t.rollback();
      return res.status(400).json({
        mensaje: 'Debes agregar al menos un ingrediente con su cantidad y unidad a la receta del menú.',
      });
    }

    // Verificar que el paciente exista
    const pac = await paciente.findByPk(id_paciente, { transaction: t });
    if (!pac) {
      await t.rollback();
      return res.status(404).json({ mensaje: 'El paciente seleccionado no existe.' });
    }

    // Crear cabecera del menú en estado PENDIENTE
    const nuevoMenu = await menu.create(
      {
        id_paciente,
        id_nutricionista: req.usuario.id_usuario,
        fecha_menu: fecha_menu || new Date().toISOString().slice(0, 10),
        turno_comida,
        nombre_menu: nombre_menu.trim(),
        descripcion_dieta: descripcion_dieta || '',
        estado: 'PENDIENTE',
      },
      { transaction: t }
    );

    // Validar cada ingrediente, verificar conversión de unidades y guardar su relación con el menú
    const resumenIngredientesTexto = [];
    for (const item of ingredientes) {
      const prod = await producto.findByPk(item.id_producto, { transaction: t });
      if (!prod) {
        await t.rollback();
        return res.status(404).json({ mensaje: `Producto ID ${item.id_producto} no encontrado.` });
      }
      const conv = convertirUnidades(item.cantidad_ingrediente, item.unidad_medida, prod.unidad_base);
      if (!conv.ok) {
        await t.rollback();
        return res.status(400).json({ mensaje: `${prod.nombre_producto}: ${conv.mensaje}` });
      }

      await menuIngrediente.create(
        {
          id_menu: nuevoMenu.id_menu,
          id_producto: prod.id_producto,
          cantidad_ingrediente: Number(item.cantidad_ingrediente),
          unidad_medida: item.unidad_medida,
          preparacion_nota: item.preparacion_nota || null,
        },
        { transaction: t }
      );
      resumenIngredientesTexto.push(`${item.cantidad_ingrediente} ${item.unidad_medida} de ${prod.nombre_producto}`);
    }

    // Registra en el historial médico del paciente
    await historialPaciente.create(
      {
        id_paciente: pac.id_paciente,
        id_usuario: req.usuario.id_usuario,
        tipo_evento: 'MENU_ASIGNADO',
        descripcion: `Nutrición asignó ${turno_comida}: "${nombre_menu}" (${resumenIngredientesTexto.join(', ')}).`,
        datos_snapshot: { id_menu: nuevoMenu.id_menu, turno_comida, nombre_menu, ingredientes },
      },
      { transaction: t }
    );

    await t.commit();

    // Registrar creación en la auditoría general
    await registrarAuditoria({
      req,
      categoria: 'COCINA_MENUS',
      accion: 'CREAR_MENU_RECETA',
      modulo: 'NUTRICION',
      detalle: `Prescribió ${turno_comida} "${nombre_menu}" para ${pac.nombre} ${pac.apellido} (Hab. ${pac.habitacion}) con ${ingredientes.length} ingrediente(s).`,
    });

    res.status(201).json({
      mensaje: `Menú "${nombre_menu}" asignado correctamente a ${pac.nombre} ${pac.apellido}.`,
      menu: nuevoMenu,
    });
  } catch (error) {
    await t.rollback();
    console.error('Error al crear menú con receta:', error);
    res.status(500).json({ mensaje: 'Error al guardar el menú y su receta.' });
  }
};

// Cocinero confirma el despacho del menú: valida stock, descuenta FIFO, guarda hora exacta y actualiza historial
const despacharMenu = async (req, res) => {
  // Abrir transacción para garantizar stock consistente, consumos FIFO y actualización de estado
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { observacion_cocina } = req.body;

    // Buscar el menú con su paciente e ingredientes vinculados
    const menuObj = await menu.findByPk(id, {
      include: [
        { model: paciente },
        { model: menuIngrediente, as: 'ingredientes', include: [{ model: producto }] },
      ],
      transaction: t,
    });

    if (!menuObj) {
      await t.rollback();
      return res.status(404).json({ mensaje: 'Menú no encontrado.' });
    }

    // Evitar despachar dos veces un mismo menú
    if (menuObj.estado === 'DESPACHADO') {
      await t.rollback();
      return res.status(400).json({ mensaje: 'Este menú ya fue despachado anteriormente.' });
    }

    // 1. Verifica disponibilidad completa antes de descontar nada
    const faltantes = [];
    for (const ing of menuObj.ingredientes) {
      const prod = ing.producto;
      const conv = convertirUnidades(ing.cantidad_ingrediente, ing.unidad_medida, prod.unidad_base);
      const reqBase = conv.ok ? Number(conv.valor.toFixed(4)) : Number(ing.cantidad_ingrediente);
      if (!conv.ok || Number(prod.stock_actual) < reqBase) {
        faltantes.push(
          `${prod.nombre_producto} (necesita ${ing.cantidad_ingrediente} ${ing.unidad_medida}, hay ${prod.stock_actual} ${prod.unidad_base})`
        );
      }
    }

    if (faltantes.length > 0) {
      await t.rollback();
      return res.status(400).json({
        mensaje: `No se puede despachar el menú por falta de stock: ${faltantes.join('; ')}.`,
        faltantes,
      });
    }

    // 2. Descuenta ingrediente por ingrediente aplicando FIFO y registrando consumos
    const resumenDescuentos = [];
    for (const ing of menuObj.ingredientes) {
      const resFifo = await descontarStockFIFO({
        id_producto: ing.id_producto,
        cantidadSolicitada: ing.cantidad_ingrediente,
        unidadSolicitada: ing.unidad_medida,
        transaction: t,
      });

      // Registrar el consumo asociado al menú despachado
      await consumo.create(
        {
          id_producto: ing.id_producto,
          id_usuario: req.usuario.id_usuario,
          id_menu: menuObj.id_menu,
          cantidad_consumida: resFifo.cantidadDescontadaBase,
          unidad_consumo: resFifo.producto.unidad_base,
          detalle_lotes_fifo: resFifo.detalleLotes,
          motivo: `Despacho Menú #${menuObj.id_menu} (${menuObj.turno_comida}) - ${menuObj.paciente ? `${menuObj.paciente.nombre} ${menuObj.paciente.apellido}` : 'General'}`,
        },
        { transaction: t }
      );

      resumenDescuentos.push(`${resFifo.producto.nombre_producto}: -${resFifo.cantidadDescontadaBase} ${resFifo.producto.unidad_base} [${resFifo.detalleLotes}]`);
    }

    // 3. Marca el menú como DESPACHADO con hora exacta
    const ahora = new Date();
    menuObj.estado = 'DESPACHADO';
    menuObj.hora_despacho = ahora;
    menuObj.id_cocinero_despacho = req.usuario.id_usuario;
    menuObj.observacion_cocina = observacion_cocina || null;
    await menuObj.save({ transaction: t });

    // Asentar el despacho en el historial del paciente si tiene uno asignado
    if (menuObj.paciente) {
      const horaLegible = ahora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
      await historialPaciente.create(
        {
          id_paciente: menuObj.paciente.id_paciente,
          id_usuario: req.usuario.id_usuario,
          tipo_evento: 'MENU_DESPACHADO',
          descripcion: `Cocina despachó ${menuObj.turno_comida} "${menuObj.nombre_menu}" a las ${horaLegible} hs.`,
          datos_snapshot: { id_menu: menuObj.id_menu, hora_despacho: ahora, descuentos: resumenDescuentos },
        },
        { transaction: t }
      );
    }

    await t.commit();

    // Auditar el despacho y el detalle de lotes descontados
    await registrarAuditoria({
      req,
      categoria: 'COCINA_MENUS',
      accion: 'DESPACHAR_MENU_FIFO',
      modulo: 'COCINA',
      detalle: `Despachó menú "${menuObj.nombre_menu}" (${menuObj.turno_comida}) para ${menuObj.paciente ? `${menuObj.paciente.nombre} ${menuObj.paciente.apellido}` : 'Paciente'}. Descuento FIFO: ${resumenDescuentos.join(' // ')}`,
    });

    res.json({
      mensaje: `Menú "${menuObj.nombre_menu}" despachado y stock descontado por FIFO.`,
      menu: menuObj,
    });
  } catch (error) {
    await t.rollback();
    console.error('Error al despachar menú:', error);
    res.status(400).json({ mensaje: error.message || 'Error al despachar el menú.' });
  }
};

// Genera automáticamente reportes de faltantes para Supervisor/Admin cuando a un menú le faltan insumos
const reportarFaltantesDeMenu = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar el menú con sus ingredientes y datos del paciente
    const menuObj = await menu.findByPk(id, {
      include: [
        { model: paciente },
        { model: menuIngrediente, as: 'ingredientes', include: [{ model: producto }] },
      ],
    });

    if (!menuObj) {
      return res.status(404).json({ mensaje: 'Menú no encontrado.' });
    }

    // Recorrer ingredientes y crear un reporte urgente por cada producto con stock insuficiente
    const creados = [];
    for (const ing of menuObj.ingredientes) {
      const prod = ing.producto;
      const conv = convertirUnidades(ing.cantidad_ingrediente, ing.unidad_medida, prod.unidad_base);
      const reqBase = conv.ok ? Number(conv.valor.toFixed(4)) : Number(ing.cantidad_ingrediente);
      if (!conv.ok || Number(prod.stock_actual) < reqBase) {
        const faltante = conv.ok ? Number((reqBase - Number(prod.stock_actual)).toFixed(4)) : ing.cantidad_ingrediente;
        const rep = await reporteFaltante.create({
          id_usuario: req.usuario.id_usuario,
          producto_solicitud: prod.nombre_producto,
          producto_solicitado: prod.nombre_producto,
          cantidad_necesaria: `${faltante} ${prod.unidad_base}`,
          urgencia: 'ALTA',
          observacion: `Faltante urgente para preparar ${menuObj.turno_comida} "${menuObj.nombre_menu}" del paciente ${menuObj.paciente ? `${menuObj.paciente.nombre} ${menuObj.paciente.apellido} (Hab. ${menuObj.paciente.habitacion})` : ''}`,
          resuelto: false,
        });
        creados.push(rep);
      }
    }

    if (creados.length === 0) {
      return res.status(400).json({ mensaje: 'Todos los ingredientes de este menú tienen stock disponible.' });
    }

    // Registrar alerta de faltantes en auditoría
    await registrarAuditoria({
      req,
      categoria: 'REPORTES',
      accion: 'ALERTA_FALTANTE_MENU',
      modulo: 'COCINA',
      detalle: `Envió alerta urgente por ${creados.length} insumo(s) faltante(s) para el menú "${menuObj.nombre_menu}".`,
    });

    res.status(201).json({
      mensaje: `Alerta enviada al Supervisor y Administrador (${creados.length} insumo(s) reportados).`,
      reportes: creados,
    });
  } catch (error) {
    console.error('Error al reportar faltantes del menú:', error);
    res.status(500).json({ mensaje: 'Error al generar el alerta de faltantes.' });
  }
};

// Elimina un menú pendiente (Nutricionista / Supervisor / Admin)
const eliminarMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const menuObj = await menu.findByPk(id);
    if (!menuObj) {
      return res.status(404).json({ mensaje: 'Menú no encontrado.' });
    }

    // Impedir borrar menús ya despachados para conservar trazabilidad de stock e historial
    if (menuObj.estado === 'DESPACHADO') {
      return res.status(400).json({ mensaje: 'No se puede eliminar un menú que ya fue despachado.' });
    }

    const nombre = menuObj.nombre_menu;
    await menuObj.destroy();

    // Auditar la eliminación del menú pendiente
    await registrarAuditoria({
      req,
      categoria: 'COCINA_MENUS',
      accion: 'ELIMINAR_MENU',
      modulo: 'NUTRICION',
      detalle: `Eliminó el menú pendiente "${nombre}" (ID ${id}).`,
    });

    res.json({ mensaje: `Menú "${nombre}" eliminado correctamente.` });
  } catch (error) {
    console.error('Error al eliminar menú:', error);
    res.status(500).json({ mensaje: 'Error al eliminar el menú.' });
  }
};

module.exports = {
  obtenerMenus,
  crearMenuConReceta,
  despacharMenu,
  reportarFaltantesDeMenu,
  eliminarMenu,
};