/**
 * Controlador para la gestión de consumos y mermas de stock.
 * Permite registrar egresos descontando del inventario y consultar el historial de movimientos.
 *
 */
const Consumo = require('../models/consumo');
const Producto = require('../models/producto');
/**
 * Registra un consumo o merma de un producto, valida el stock disponible,
 * actualiza `stock_actual` del producto y guarda el movimiento en `Consumo`.
 *
 * @async
 * @function registrarConsumo
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} [req.usuario] - Datos del usuario autenticado inyectados por middleware.
 * @param {number|string} [req.usuario.id_usuario] - ID del usuario si viene como `id_usuario`.
 * @param {number|string} [req.usuario.id] - ID del usuario si viene como `id`.
 * @param {Object} req.body - Datos de la operación de consumo o merma.
 * @param {number|string} req.body.id_producto - ID del producto afectado.
 * @param {number|string} req.body.cantidad_consumida - Cantidad a descontar del stock.
 * @param {string} req.body.unidad_consumo - Unidad en la que se expresa el consumo.
 * @param {string} req.body.motivo - Motivo del consumo o merma.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con estado HTTP (201, 400, 401, 404 o 500) y el consumo creado.
 */

// Registrar consumo o merma (descuento de stock)

exports.registrarConsumo = async (req, res) => {
  try {

    // Extraer de forma segura el ID del usuario del token
    const idusuario = req.usuario?.id_usuario || req.usuario?.id;

    if (!idusuario) {
      return res.status(401).json({ mensaje: 'Acceso denegado: Token inválido o sin ID de usuario.' });
    }

    const { id_producto, cantidad_consumida, unidad_consumo, motivo } = req.body;

    // Validar que lleguen todos los datos requeridos antes de consultar la base de datos
    if (!id_producto || !cantidad_consumida || !unidad_consumo || !motivo) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios para registrar la operación.' });
    }

    // Buscar el producto en la base de datos
    const producto = await Producto.findByPk(id_producto);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado en el inventario.' });
    }

    // Convertir a número decimal para evitar concatenaciones o comparaciones con strings
    const cantidadARestar = parseFloat(cantidad_consumida);
    const stockActual = parseFloat(producto.stock_actual);

    // Impedir que el stock quede por debajo de cero
    if (stockActual < cantidadARestar) {
      return res.status(400).json({ mensaje: `Stock insuficiente. Stock actual disponible: ${stockActual} ${producto.unidad_base}` });
    }

    // Descontar el stock y persistir el nuevo saldo del producto
    const nuevoStock = stockActual - cantidadARestar;
    producto.stock_actual = nuevoStock;
    await producto.save();

    // Registrar el movimiento en la tabla de consumos/mermas asociado al usuario autenticado
    const nuevoConsumo = await Consumo.create({
      id_producto,
      id_usuario: idusuario,
      cantidad_consumida: cantidadARestar,
      unidad_consumo,
      motivo
    });

    return res.status(201).json({
      mensaje: `¡Operación registrada con éxito! Nuevo stock de ${producto.nombre_producto}: ${nuevoStock} ${producto.unidad_base}`,
      consumo: nuevoConsumo
    });

  } catch (error) {
    console.error('Error al registrar consumo o merma:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor al procesar la operación.' });
  }
};

/**
 * Obtiene el listado completo de consumos y mermas ordenados del más reciente al más antiguo,
 * incluyendo el nombre y la unidad base de cada producto relacionado.
 *
 * @async
 * @function obtenerConsumos
 * @param {Object} req - Objeto de petición HTTP de Express.
 * @param {Object} res - Objeto de respuesta HTTP de Express.
 * @returns {Promise<Object>} Respuesta JSON con el array de consumos (HTTP 200) o error (HTTP 500).
 */
exports.obtenerConsumos = async (req, res) => {
  try {
    const consumos = await Consumo.findAll({
      include: [
        { model: Producto, attributes: ['nombre_producto', 'unidad_base'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(consumos);
  } catch (error) {
    console.error('Error al obtener consumos:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor.' });
  }
};