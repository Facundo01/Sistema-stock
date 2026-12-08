import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// Patologías clínicas predefinidas para categorizar el censo de pacientes
const PATOLOGIAS_PREDEFINIDAS = [
  'Ninguna / General',
  'Diabetes',
  'Hipertensión / Hiposódica',
  'Cuadro Gastrointestinal (Diarrea / Blanda)',
  'Celiaquía (Libre de TACC)',
  'Post-Operatorio / Líquida',
  'Insuficiencia Renal',
  'Otra (Ver observaciones)'
];

// Base URL del backend: usa VITE_API_URL si está definida (producción/entorno) o localhost:3000 en desarrollo
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Contenido de Ayuda y Preguntas Frecuentes (FAQ) segmentado por rol de usuario
const AYUDA_POR_ROL = {
  administrador: {
    titulo: 'Centro de Ayuda — Administrador',
    intro: 'Gestiona el personal, los permisos operativos, el catálogo de insumos, los pacientes, los historiales y la auditoría.',
    botones: [
      {
        boton: 'Registrar Ingreso de Paciente',
        uso: 'Da de alta a un paciente internado con habitación, cama, patología y observaciones dietarias.'
      },
      {
        boton: 'Guardar / Sumar Stock',
        uso: 'Crea un producto nuevo o suma cantidades a uno existente y registra el ingreso en el historial de compras.'
      },
      {
        boton: 'Eliminar (en Inventario)',
        uso: 'Quita un producto del catálogo base y deja constancia en la auditoría.'
      },
      {
        boton: 'Crear Personal / Resetear Clave / Eliminar',
        uso: 'Crea cuentas (cocinero, nutricionista, supervisor o administrador), cambia claves o elimina personal no administrador.'
      },
      {
        boton: 'Marcar Resuelto',
        uso: 'Cierra un reporte de faltante enviado desde cocina y registra el evento en auditoría.'
      }
    ],
    faq: [
      {
        q: '¿Por qué no aparece o falla eliminar a un usuario administrador?',
        a: 'Por seguridad y regla de negocio, los usuarios con rol administrador no pueden eliminarse entre sí ni a sí mismos.'
      },
      {
        q: '¿En qué se diferencia el Supervisor del Administrador?',
        a: 'El Supervisor puede gestionar pacientes, stock/compras, eliminar productos, resolver reportes y consultar historiales/auditoría, pero no puede crear ni eliminar usuarios ni cambiar contraseñas.'
      },
      {
        q: '¿Dónde veo lo comprado en el mes y lo consumido por día o mes?',
        a: 'En las secciones inferiores de Historial y Resumen de Compras (mensual) e Historial y Resúmenes de Consumo/Merma (diario y mensual).'
      }
    ]
  },
  supervisor: {
    titulo: 'Centro de Ayuda — Supervisor',
    intro: 'Supervisa el censo de pacientes, el stock y las compras, los reportes de cocina, los consumos/mermas y la auditoría.',
    botones: [
      {
        boton: 'Registrar Ingreso de Paciente / Dar Alta / Eliminar',
        uso: 'Administra ingresos y altas/bajas de pacientes internados; cada acción queda registrada en auditoría.'
      },
      {
        boton: 'Guardar / Sumar Stock y Eliminar Producto',
        uso: 'Registra compras/ingresos de stock o elimina productos del inventario, quedando asentado en compras y auditoría.'
      },
      {
        boton: 'Marcar Resuelto',
        uso: 'Atiende y cierra reportes de faltantes de cocina una vez cubiertos o verificados.'
      },
      {
        boton: 'Actualizar Datos',
        uso: 'Sincroniza en tiempo real pacientes, stock, compras, consumos, reportes y auditoría.'
      }
    ],
    faq: [
      {
        q: '¿Puedo crear usuarios o restablecer contraseñas como Supervisor?',
        a: 'No. La gestión de cuentas de personal y claves corresponde exclusivamente al Administrador.'
      },
      {
        q: '¿Quedan grabados los cambios que hago como Supervisor?',
        a: 'Sí. Altas/bajas de pacientes, ingresos/eliminaciones de productos y resolución de reportes quedan registrados en la Auditoría.'
      }
    ]
  },
  nutricionista: {
    titulo: 'Centro de Ayuda — Nutricionista',
    intro: 'Consulta el censo por patología y asigna o actualiza las dietas diarias de cada paciente internado.',
    botones: [
      {
        boton: 'Tarjetas de Patología y Botón "Mostrar Todos"',
        uso: 'Filtra rápidamente los pacientes según su patología clínica (ej. Diabetes, Celiaquía, Hiposódica).'
      },
      {
        boton: 'Asignar Dieta del Día al Paciente',
        uso: 'Guarda el protocolo nutricional y el detalle de comida para el paciente seleccionado.'
      },
      {
        boton: 'Actualizar / Eliminar Dieta',
        uso: 'Elimina una dieta asignada para reemplazarla por una nueva prescripción.'
      }
    ],
    faq: [
      {
        q: '¿Cómo asigno un menú a un paciente específico?',
        a: 'En "Módulo de Nutrición", elegí al paciente en el desplegable, seleccioná el protocolo de dieta, escribí el detalle y pulsá "Asignar Dieta del Día al Paciente".'
      },
      {
        q: '¿Puedo ver los insumos disponibles antes de planificar?',
        a: 'Sí, al final de la pantalla tenés el "Inventario Actual en Stock" con las cantidades y unidades vigentes.'
      }
    ]
  },
  cocinero: {
    titulo: 'Centro de Ayuda — Cocinero',
    intro: 'Consulta las dietas del día y el censo, registra consumos o mermas de cocina y reporta faltantes.',
    botones: [
      {
        boton: 'Procesar Operación',
        uso: 'Descuenta del stock la cantidad usada en preparación o reportada como merma/descarte (ej. producto dañado o plagas).'
      },
      {
        boton: 'Enviar Reporte al Administrador',
        uso: 'Envía una solicitud o aviso de faltante indicando producto, cantidad aproximada, urgencia y observación.'
      },
      {
        boton: 'Actualizar Datos',
        uso: 'Refresca el stock actual, las dietas del día y el censo de pacientes.'
      }
    ],
    faq: [
      {
        q: '¿Qué diferencia hay entre "Preparación de Menú Diario" y "MERMA / DESCARTE"?',
        a: 'Ambos descuentan stock del inventario, pero la opción de Merma identifica pérdidas o descartes para el resumen diario y mensual.'
      },
      {
        q: '¿Qué pasa si ingreso una cantidad mayor al stock disponible?',
        a: 'El sistema bloquea la operación y te informa el stock actual disponible para evitar saldos negativos.'
      }
    ]
  }
};

function App() {
  // Estado de sesión del usuario autenticado
  const [usuario, setUsuario] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');

  // Estado del Centro de Ayuda / FAQ (se abre con F1 o con el botón de Ayuda)
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const [busquedaAyuda, setBusquedaAyuda] = useState('');

  // Listados principales sincronizados con el backend
  const [productos, setProductos] = useState([]);
  const [menus, setMenus] = useState([]);
  const [usuariosLista, setUsuariosLista] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [reportes, setReportes] = useState([]);

  // Historiales y resúmenes (compras, consumos/mermas y auditoría)
  const [comprasHistorial, setComprasHistorial] = useState([]);
  const [resumenComprasMensual, setResumenComprasMensual] = useState([]);
  const [consumosHistorial, setConsumosHistorial] = useState([]);
  const [resumenConsumoDiario, setResumenConsumoDiario] = useState([]);
  const [resumenConsumoMensual, setResumenConsumoMensual] = useState([]);
  const [auditoriaLista, setAuditoriaLista] = useState([]);

  // Filtro interactivo para la vista categórica de pacientes
  const [filtroPatologia, setFiltroPatologia] = useState('TODAS');

  // Formulario de Productos / Compras (Administrador y Supervisor)
  const [formDataProducto, setFormDataProducto] = useState({
    nombre_producto: '',
    descripcion: '',
    stock_minimo: '',
    stock_actual: '',
    unidad_base: '',
    observacion: ''
  });
  const [mensajeProducto, setMensajeProducto] = useState('');

  // Formulario de Personal (Administrador)
  const [formDataUser, setFormDataUser] = useState({
    name: '',
    surname: '',
    dni: '',
    email: '',
    password: '',
    rol: 'cocinero'
  });
  const [mensajeUser, setMensajeUser] = useState('');

  // Formulario de Pacientes (Administrador y Supervisor)
  const [formDataPaciente, setFormDataPaciente] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    patologia: 'Ninguna / General',
    observaciones: '',
    habitacion: '',
    cama: '',
    acompanante: ''
  });
  const [mensajePaciente, setMensajePaciente] = useState('');

  // Formulario de Menús (Nutricionista)
  const [formDataMenu, setFormDataMenu] = useState({
    id_paciente: '',
    nombre_menu: '',
    descripcion_dieta: ''
  });
  const [mensajeMenu, setMensajeMenu] = useState('');

  // Formulario de Consumo / Merma (Cocinero)
  const [formDataConsumo, setFormDataConsumo] = useState({
    id_producto: '',
    cantidad_consumida: '',
    unidad_consumo: '',
    motivo: 'Preparación en cocina'
  });
  const [mensajeConsumo, setMensajeConsumo] = useState('');

  // Formulario de Reporte de Faltantes (Cocinero)
  const [formDataReporte, setFormDataReporte] = useState({
    producto_solicitado: '',
    cantidad_necesaria: '',
    urgencia: 'Normal',
    observacion: ''
  });
  const [mensajeReporte, setMensajeReporte] = useState('');

  // Atajo de teclado F1: intercepta la ayuda del navegador y abre el Centro de Ayuda de la app
  useEffect(() => {
    const manejarTecla = (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setAyudaAbierta((prev) => !prev);
      } else if (e.key === 'Escape') {
        setAyudaAbierta(false);
      }
    };
    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, []);

  // Carga los datos permitidos según el rol del usuario autenticado
  const cargarDatos = async (token, rolActual) => {
    const config = { headers: { Authorization: `Bearer ${token}` } };
    try {
      const [resProd, resMenu, resPacientes] = await Promise.all([
        axios.get(`${API_URL}/api/productos`, config),
        axios.get(`${API_URL}/api/menus`, config),
        axios.get(`${API_URL}/api/pacientes`, config)
      ]);
      setProductos(resProd.data);
      setMenus(resMenu.data);
      setPacientes(resPacientes.data);

      // Reportes y consumos/mermas (con resúmenes diario y mensual)
      if (['administrador', 'supervisor', 'cocinero'].includes(rolActual)) {
        const resReportes = await axios.get(`${API_URL}/api/reportes`, config);
        setReportes(resReportes.data);
      } else {
        setReportes([]);
      }

      const resConsumos = await axios.get(`${API_URL}/api/consumos`, config);
      if (Array.isArray(resConsumos.data)) {
        setConsumosHistorial(resConsumos.data);
        setResumenConsumoDiario([]);
        setResumenConsumoMensual([]);
      } else {
        setConsumosHistorial(resConsumos.data.consumos || []);
        setResumenConsumoDiario(resConsumos.data.resumenDiario || []);
        setResumenConsumoMensual(resConsumos.data.resumenMensual || []);
      }

      // Historial/resumen de compras y auditoría para Administrador y Supervisor
      if (['administrador', 'supervisor'].includes(rolActual)) {
        const [resCompras, resAuditoria] = await Promise.all([
          axios.get(`${API_URL}/api/productos/compras`, config),
          axios.get(`${API_URL}/api/auditoria`, config)
        ]);
        setComprasHistorial(resCompras.data.compras || []);
        setResumenComprasMensual(resCompras.data.resumenMensual || []);
        setAuditoriaLista(resAuditoria.data || []);
      } else {
        setComprasHistorial([]);
        setResumenComprasMensual([]);
        setAuditoriaLista([]);
      }

      // Listado de usuarios solo para Administrador y Supervisor
      if (['administrador', 'supervisor'].includes(rolActual)) {
        const resUsers = await axios.get(`${API_URL}/api/usuarios`, config);
        setUsuariosLista(resUsers.data);
      } else {
        setUsuariosLista([]);
      }
    } catch (error) {
      console.error('Error al sincronizar datos:', error);
    }
  };

  // Restaura sesión guardada en localStorage al recargar
  useEffect(() => {
    const token = localStorage.getItem('token');
    const rol = localStorage.getItem('rol');
    const userEmail = localStorage.getItem('email');
    const userName = localStorage.getItem('nombre');

    if (token && rol) {
      setUsuario({ email: userEmail, rol, token, nombre: userName || 'Usuario' });
      cargarDatos(token, rol);
    }
  }, []);

  // Autenticación contra el backend
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    try {
      const response = await axios.post(`${API_URL}/api/usuarios/login`, { email, password });
      const { token, usuario: datosUsuario } = response.data;
      const nombreCompleto = `${datosUsuario.name} ${datosUsuario.surname}`;

      localStorage.setItem('token', token);
      localStorage.setItem('rol', datosUsuario.rol);
      localStorage.setItem('email', datosUsuario.email);
      localStorage.setItem('nombre', nombreCompleto);

      setUsuario({
        email: datosUsuario.email,
        rol: datosUsuario.rol,
        token,
        nombre: nombreCompleto
      });
      cargarDatos(token, datosUsuario.rol);
    } catch (err) {
      setErrorLogin(err.response?.data?.mensaje || 'Error al iniciar sesión');
    }
  };

  // Limpia sesión y estados en memoria
  const handleLogout = () => {
    localStorage.clear();
    setUsuario(null);
    setAyudaAbierta(false);
    setProductos([]);
    setMenus([]);
    setUsuariosLista([]);
    setPacientes([]);
    setReportes([]);
    setComprasHistorial([]);
    setResumenComprasMensual([]);
    setConsumosHistorial([]);
    setResumenConsumoDiario([]);
    setResumenConsumoMensual([]);
    setAuditoriaLista([]);
  };

  // --- FUNCIONES PRODUCTOS / COMPRAS (ADMINISTRADOR Y SUPERVISOR) ---
  const handleCrearProducto = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/api/productos`, formDataProducto, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajeProducto(res.data.mensaje);
      setFormDataProducto({
        nombre_producto: '',
        descripcion: '',
        stock_minimo: '',
        stock_actual: '',
        unidad_base: '',
        observacion: ''
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajeProducto(err.response?.data?.mensaje || 'Error al registrar producto');
    }
  };

  const handleEliminarProducto = async (id_producto, nombreProd) => {
    if (!window.confirm(`¿Eliminar "${nombreProd}" del catálogo de productos?`)) return;
    try {
      await axios.delete(`${API_URL}/api/productos/${id_producto}`, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al eliminar el producto');
    }
  };

  // --- FUNCIONES ADMINISTRADOR DE PERSONAL ---
  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/usuarios/registro`, formDataUser, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajeUser('¡Personal registrado con éxito!');
      setFormDataUser({ name: '', surname: '', dni: '', email: '', password: '', rol: 'cocinero' });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajeUser(err.response?.data?.mensaje || 'Error al registrar personal');
    }
  };

  const handleEliminarUsuario = async (id_usuario) => {
    if (!window.confirm('¿Estás seguro de eliminar este usuario?')) return;
    try {
      await axios.delete(`${API_URL}/api/usuarios/${id_usuario}`, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al eliminar usuario');
    }
  };

  const handleResetPassword = async (id_usuario, nombreUsuario) => {
    const nuevaPassword = prompt(`Ingrese la nueva contraseña temporal para el usuario ${nombreUsuario}:`);
    if (!nuevaPassword) return;
    try {
      const res = await axios.put(
        `${API_URL}/api/usuarios/${id_usuario}/reset-password`,
        { nuevaPassword },
        { headers: { Authorization: `Bearer ${usuario.token}` } }
      );
      alert(res.data.mensaje);
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al restablecer la contraseña');
    }
  };

  // --- FUNCIONES PACIENTES Y REPORTES (ADMINISTRADOR Y SUPERVISOR) ---
  const handleCrearPaciente = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/api/pacientes`, formDataPaciente, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajePaciente(res.data.mensaje);
      setFormDataPaciente({
        nombre: '',
        apellido: '',
        dni: '',
        patologia: 'Ninguna / General',
        observaciones: '',
        habitacion: '',
        cama: '',
        acompanante: ''
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajePaciente(err.response?.data?.mensaje || 'Error al registrar paciente');
    }
  };

  const handleEliminarPaciente = async (id_paciente) => {
    if (!window.confirm('¿Confirmar el alta médica / baja de este paciente del sistema?')) return;
    try {
      await axios.delete(`${API_URL}/api/pacientes/${id_paciente}`, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al dar de alta al paciente');
    }
  };

  const handleResolverReporte = async (id_reporte) => {
    try {
      await axios.put(
        `${API_URL}/api/reportes/${id_reporte}/resolver`,
        {},
        { headers: { Authorization: `Bearer ${usuario.token}` } }
      );
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert('Error al marcar el reporte como resuelto');
    }
  };

  // --- FUNCIONES NUTRICIONISTA ---
  const handleCrearMenu = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/api/menus`, formDataMenu, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajeMenu(res.data.mensaje || '¡Menú clínico registrado con éxito!');
      setFormDataMenu({ id_paciente: '', nombre_menu: '', descripcion_dieta: '' });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajeMenu(err.response?.data?.mensaje || 'Error al crear menú');
    }
  };

  const handleEliminarMenu = async (id_menu) => {
    if (!window.confirm('¿Estás seguro de eliminar este menú clínico?')) return;
    try {
      await axios.delete(`${API_URL}/api/menus/${id_menu}`, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      alert('Error al eliminar el menú');
    }
  };

  // --- FUNCIONES COCINERO ---
  const handleRegistrarConsumo = async (e) => {
    e.preventDefault();
    setMensajeConsumo('');
    try {
      const res = await axios.post(`${API_URL}/api/consumos`, formDataConsumo, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajeConsumo(res.data.mensaje);
      setFormDataConsumo({
        id_producto: '',
        cantidad_consumida: '',
        unidad_consumo: '',
        motivo: 'Preparación en cocina'
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajeConsumo(err.response?.data?.mensaje || 'Error al registrar operación');
    }
  };

  const handleEnviarReporte = async (e) => {
    e.preventDefault();
    setMensajeReporte('');
    try {
      const res = await axios.post(`${API_URL}/api/reportes`, formDataReporte, {
        headers: { Authorization: `Bearer ${usuario.token}` }
      });
      setMensajeReporte(res.data.mensaje);
      setFormDataReporte({
        producto_solicitado: '',
        cantidad_necesaria: '',
        urgencia: 'Normal',
        observacion: ''
      });
      cargarDatos(usuario.token, usuario.rol);
    } catch (err) {
      setMensajeReporte(err.response?.data?.mensaje || 'Error al enviar reporte');
    }
  };

  // --- AGRUPACIÓN CATEGÓRICA DE PACIENTES POR PATOLOGÍA ---
  const conteoPorPatologia = pacientes.reduce((acc, pac) => {
    const cat = pac.patologia || 'Ninguna / General';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const pacientesFiltrados =
    filtroPatologia === 'TODAS'
      ? pacientes
      : pacientes.filter((p) => (p.patologia || 'Ninguna / General') === filtroPatologia);

  // --- MODAL / CENTRO DE AYUDA (F1) FILTRADO POR ROL Y BÚSQUEDA ---
  const renderCentroAyuda = () => {
    if (!ayudaAbierta) return null;
    const rolClave = usuario?.rol && AYUDA_POR_ROL[usuario.rol] ? usuario.rol : 'cocinero';
    const guia = AYUDA_POR_ROL[rolClave];
    const term = busquedaAyuda.trim().toLowerCase();

    const botonesFiltrados = guia.botones.filter(
      (b) => !term || b.boton.toLowerCase().includes(term) || b.uso.toLowerCase().includes(term)
    );
    const faqFiltrado = guia.faq.filter(
      (f) => !term || f.q.toLowerCase().includes(term) || f.a.toLowerCase().includes(term)
    );

    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '20px'
        }}
      >
        <div
          style={{
            background: '#1b1f2a',
            color: '#fff',
            border: '1px solid #60a5fa',
            borderRadius: '10px',
            maxWidth: '720px',
            width: '100%',
            maxHeight: '85vh',
            overflowY: 'auto',
            padding: '24px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ margin: 0, color: '#93c5fd' }}>{guia.titulo}</h2>
            <button
              onClick={() => setAyudaAbierta(false)}
              style={{
                background: '#dc2626',
                color: '#fff',
                border: 'none',
                borderRadius: '5px',
                padding: '6px 12px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              Cerrar (Esc)
            </button>
          </div>

          <p style={{ color: '#cbd5e1', marginTop: '8px', fontSize: '0.92em' }}>{guia.intro}</p>

          <input
            type="text"
            placeholder="Describe el problema o busca un botón / pregunta (ej. stock, dieta, merma, admin)..."
            value={busquedaAyuda}
            onChange={(e) => setBusquedaAyuda(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '11px 14px',
              background: '#0f172a',
              color: '#fff',
              border: '1px solid #475569',
              borderRadius: '6px',
              marginBottom: '18px',
              fontSize: '0.95em'
            }}
          />

          <h3 style={{ margin: '0 0 10px', color: '#60a5fa', fontSize: '1.05em' }}>
            Guía de Botones y Acciones de tu Rol
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            {botonesFiltrados.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.9em' }}>No hay guías que coincidan con tu búsqueda.</p>
            ) : (
              botonesFiltrados.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#262d3d',
                    padding: '10px 14px',
                    borderRadius: '6px',
                    borderLeft: '3px solid #60a5fa'
                  }}
                >
                  <strong style={{ color: '#fde68a' }}>{item.boton}:</strong>{' '}
                  <span style={{ color: '#e2e8f0', fontSize: '0.9em' }}>{item.uso}</span>
                </div>
              ))
            )}
          </div>

          <h3 style={{ margin: '0 0 10px', color: '#34d399', fontSize: '1.05em' }}>
            Preguntas Frecuentes (FAQ)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {faqFiltrado.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.9em' }}>No hay preguntas frecuentes que coincidan.</p>
            ) : (
              faqFiltrado.map((f, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#262d3d',
                    padding: '10px 14px',
                    borderRadius: '6px',
                    borderLeft: '3px solid #34d399'
                  }}
                >
                  <div style={{ fontWeight: 'bold', color: '#a7f3d0', marginBottom: '4px' }}>¿{f.q.replace(/^¿/, '')}</div>
                  <div style={{ color: '#e2e8f0', fontSize: '0.9em' }}>{f.a}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- PANTALLA DE LOGIN ---
  if (!usuario) {
    return (
      <div
        style={{
          maxWidth: '400px',
          margin: '80px auto',
          padding: '30px',
          background: '#1e1e1e',
          color: '#fff',
          borderRadius: '8px',
          border: '1px solid #333'
        }}
      >
        {renderCentroAyuda()}
        <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>Sistema Hospital Login</h2>
        {errorLogin && <p style={{ color: '#ef4444', textAlign: 'center' }}>{errorLogin}</p>}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              padding: '12px',
              background: '#2a2a2a',
              color: '#fff',
              border: '1px solid #444',
              borderRadius: '4px'
            }}
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              padding: '12px',
              background: '#2a2a2a',
              color: '#fff',
              border: '1px solid #444',
              borderRadius: '4px'
            }}
          />
          <button
            type="submit"
            style={{
              padding: '12px',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Ingresar
          </button>
        </form>
        <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.8em', marginTop: '14px' }}>
          Presioná <strong>F1</strong> en cualquier momento para ver la ayuda.
        </p>
      </div>
    );
  }

  const esGestorOperativo = ['administrador', 'supervisor'].includes(usuario.rol);

  return (
    <div
      style={{
        padding: '30px',
        fontFamily: 'Arial',
        maxWidth: '1080px',
        margin: '0 auto',
        color: '#fff',
        background: '#121212',
        minHeight: '100vh'
      }}
    >
      {renderCentroAyuda()}

      {/* ENCABEZADO */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #333',
          paddingBottom: '15px',
          marginBottom: '25px',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Panel de {usuario.rol.toUpperCase()}</h2>
          <p style={{ color: '#aaa', margin: '5px 0 0', fontSize: '0.9em' }}>
            Sesión activa: <strong style={{ color: '#fff' }}>{usuario.nombre}</strong> ({usuario.email})
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setAyudaAbierta(true)}
            style={{
              padding: '8px 12px',
              background: '#1d4ed8',
              color: '#fff',
              border: '1px solid #60a5fa',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '0.85em'
            }}
          >
            Ayuda y FAQ (F1)
          </button>
          <button
            onClick={() => cargarDatos(usuario.token, usuario.rol)}
            style={{
              padding: '8px 12px',
              background: '#374151',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '0.85em'
            }}
          >
            Actualizar Datos
          </button>
          <button
            onClick={handleLogout}
            style={{
              padding: '8px 16px',
              background: '#dc2626',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* CENSO DE PACIENTES INTERNADOS (TODOS LOS ROLES)                       */}
      {/* ===================================================================== */}
      <div
        style={{
          background: '#1e1e1e',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '25px',
          border: '1px solid #8b5cf6'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '15px'
          }}
        >
          <h3 style={{ margin: 0, color: '#a78bfa' }}>
            Censo de Pacientes Internados - Vista Categórica e Individual ({pacientes.length} Total)
          </h3>
          {filtroPatologia !== 'TODAS' && (
            <button
              onClick={() => setFiltroPatologia('TODAS')}
              style={{
                background: '#4b5563',
                color: '#fff',
                border: 'none',
                padding: '5px 10px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.8em'
              }}
            >
              Mostrar Todos ({pacientes.length})
            </button>
          )}
        </div>

        {pacientes.length === 0 ? (
          <p style={{ color: '#888', margin: 0 }}>No hay pacientes internados actualmente.</p>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
              <div
                onClick={() => setFiltroPatologia('TODAS')}
                style={{
                  background: filtroPatologia === 'TODAS' ? '#6d28d9' : '#2a2a2a',
                  border: filtroPatologia === 'TODAS' ? '1px solid #c4b5fd' : '1px solid #444',
                  padding: '10px 15px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  minWidth: '130px'
                }}
              >
                <div style={{ fontSize: '0.8em', color: '#ddd' }}>TOTAL INTERNADOS</div>
                <div style={{ fontSize: '1.4em', fontWeight: 'bold', color: '#fff' }}>{pacientes.length}</div>
              </div>

              {Object.entries(conteoPorPatologia).map(([categoria, cantidad]) => (
                <div
                  key={categoria}
                  onClick={() => setFiltroPatologia(categoria)}
                  style={{
                    background: filtroPatologia === categoria ? '#6d28d9' : '#2a2a2a',
                    border: filtroPatologia === categoria ? '1px solid #c4b5fd' : '1px solid #444',
                    padding: '10px 15px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    minWidth: '150px'
                  }}
                >
                  <div style={{ fontSize: '0.8em', color: '#c4b5fd', fontWeight: 'bold' }}>{categoria}</div>
                  <div style={{ fontSize: '1.3em', fontWeight: 'bold', color: '#fff' }}>
                    {cantidad} {cantidad === 1 ? 'paciente' : 'pacientes'}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '0.85em', color: '#aaa', marginBottom: '8px' }}>
              Mostrando detalle individual:{' '}
              <strong style={{ color: '#fff' }}>
                {filtroPatologia === 'TODAS' ? 'Todos los pacientes' : filtroPatologia}
              </strong>{' '}
              ({pacientesFiltrados.length})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
              {pacientesFiltrados.map((pac) => (
                <div
                  key={pac.id_paciente}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#2a2a2a',
                    padding: '10px 14px',
                    borderRadius: '4px',
                    borderLeft: '4px solid #8b5cf6'
                  }}
                >
                  <div>
                    <strong>
                      {pac.nombre} {pac.apellido}
                    </strong>{' '}
                    (DNI: {pac.dni || 'N/A'}) -{' '}
                    <span style={{ color: '#c4b5fd' }}>
                      Hab: {pac.habitacion} | Cama: {pac.cama}
                    </span>
                    <div style={{ fontSize: '0.85em', color: '#ddd', marginTop: '3px' }}>
                      Categoría:{' '}
                      <span
                        style={{
                          background: '#4c1d95',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          fontSize: '0.9em'
                        }}
                      >
                        {pac.patologia}
                      </span>{' '}
                      | Acompañante: <em>{pac.acompanante}</em>
                    </div>
                    {pac.observaciones && (
                      <div style={{ fontSize: '0.82em', color: '#fbbf24', marginTop: '3px' }}>
                        Obs. Clínica: {pac.observaciones}
                      </div>
                    )}
                  </div>

                  {esGestorOperativo && (
                    <button
                      onClick={() => handleEliminarPaciente(pac.id_paciente)}
                      style={{
                        background: '#dc2626',
                        color: '#fff',
                        border: 'none',
                        padding: '6px 10px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.8em',
                        fontWeight: 'bold'
                      }}
                    >
                      Dar Alta / Eliminar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MÓDULOS OPERATIVOS: ADMINISTRADOR Y SUPERVISOR                        */}
      {/* ===================================================================== */}
      {esGestorOperativo && (
        <>
          {/* 1. ALTA DE PACIENTE */}
          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #8b5cf6'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#a78bfa' }}>Registrar Ingreso de Paciente</h3>
            {mensajePaciente && (
              <p style={{ color: mensajePaciente.includes('éxito') ? '#4ade80' : '#ef4444' }}>{mensajePaciente}</p>
            )}
            <form onSubmit={handleCrearPaciente} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Nombre del Paciente"
                  value={formDataPaciente.nombre}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, nombre: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '160px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="Apellido"
                  value={formDataPaciente.apellido}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, apellido: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '160px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="DNI"
                  value={formDataPaciente.dni}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, dni: e.target.value })}
                  style={{ flex: 1, minWidth: '140px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <select
                  value={formDataPaciente.patologia}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, patologia: e.target.value })}
                  required
                  style={{ flex: 2, minWidth: '220px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                >
                  {PATOLOGIAS_PREDEFINIDAS.map((pat) => (
                    <option key={pat} value={pat}>
                      {pat}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Habitación (ej. 102)"
                  value={formDataPaciente.habitacion}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, habitacion: e.target.value })}
                  style={{ flex: 1, minWidth: '120px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="Cama (ej. B)"
                  value={formDataPaciente.cama}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, cama: e.target.value })}
                  style={{ flex: 1, minWidth: '120px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Observaciones clínicas opcionales"
                  value={formDataPaciente.observaciones}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, observaciones: e.target.value })}
                  style={{ flex: 1, minWidth: '200px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="Acompañante/s"
                  value={formDataPaciente.acompanante}
                  onChange={(e) => setFormDataPaciente({ ...formDataPaciente, acompanante: e.target.value })}
                  style={{ flex: 1, minWidth: '200px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
              </div>

              <button
                type="submit"
                style={{ padding: '10px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Registrar Ingreso de Paciente
              </button>
            </form>
          </div>

          {/* 2. REPORTES DE FALTANTES DESDE COCINA */}
          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #f59e0b'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#fbbf24' }}>Pedidos y Reportes de Faltantes (Cocina)</h3>
            {reportes.length === 0 ? (
              <p style={{ color: '#888', margin: 0 }}>No hay pedidos ni reportes pendientes de cocina.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {reportes.map((rep) => (
                  <div
                    key={rep.id_reporte}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#2a2a2a',
                      padding: '12px 15px',
                      borderRadius: '4px',
                      borderLeft: rep.urgencia === 'Urgente' ? '4px solid #ef4444' : '4px solid #f59e0b'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          background: rep.urgencia === 'Urgente' ? '#7f1d1d' : '#78350f',
                          color: '#fff',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.75em',
                          fontWeight: 'bold',
                          marginRight: '8px'
                        }}
                      >
                        {rep.urgencia.toUpperCase()}
                      </span>
                      <strong>{rep.producto_solicitado}</strong> - Cantidad: <strong>{rep.cantidad_necesaria}</strong>
                      {rep.observacion && (
                        <p style={{ margin: '4px 0 0', color: '#ccc', fontSize: '0.85em' }}>Nota: {rep.observacion}</p>
                      )}
                      <small style={{ color: '#888' }}>
                        Reportado por: {rep.usuario ? `${rep.usuario.name} ${rep.usuario.surname}` : 'Cocinero'}
                      </small>
                    </div>
                    <button
                      onClick={() => handleResolverReporte(rep.id_reporte)}
                      style={{
                        background: '#059669',
                        color: '#fff',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '0.85em'
                      }}
                    >
                      Marcar Resuelto
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. ALERTAS DE STOCK MÍNIMO */}
          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #ef4444'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#f87171' }}>Alertas de Stock Mínimo y Reposición</h3>
            {productos.filter((p) => parseFloat(p.stock_actual) <= parseFloat(p.stock_minimo)).length === 0 ? (
              <p style={{ color: '#888', margin: 0 }}>Todo el inventario está en niveles óptimos.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {productos
                  .filter((p) => parseFloat(p.stock_actual) <= parseFloat(p.stock_minimo))
                  .map((prodCritico) => (
                    <li
                      key={`stock-${prodCritico.id_producto}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: '#2a2a2a',
                        padding: '10px 15px',
                        borderRadius: '4px',
                        borderLeft: '4px solid #ef4444'
                      }}
                    >
                      <span>
                        <strong>{prodCritico.nombre_producto}</strong> está bajo mínimos. Disponible:{' '}
                        <span style={{ color: '#f87171' }}>
                          {prodCritico.stock_actual} {prodCritico.unidad_base}
                        </span>{' '}
                        (Mínimo: {prodCritico.stock_minimo}).
                      </span>
                      <span
                        style={{
                          background: '#7f1d1d',
                          color: '#fca5a5',
                          padding: '4px 10px',
                          borderRadius: '4px',
                          fontSize: '0.85em',
                          fontWeight: 'bold'
                        }}
                      >
                        Reposición Requerida
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          {/* 4. INGRESO DE PRODUCTOS / COMPRAS */}
          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #3b82f6'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#60a5fa' }}>
              Administrar Productos / Registrar Compra de Stock
            </h3>
            {mensajeProducto && (
              <p style={{ color: mensajeProducto.includes('éxito') || mensajeProducto.includes('sumaron') ? '#4ade80' : '#ef4444' }}>
                {mensajeProducto}
              </p>
            )}
            <form onSubmit={handleCrearProducto} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Nombre (ej. Arroz Lucchetti)"
                  value={formDataProducto.nombre_producto}
                  onChange={(e) => setFormDataProducto({ ...formDataProducto, nombre_producto: e.target.value })}
                  required
                  style={{ flex: 2, minWidth: '200px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <select
                  value={formDataProducto.unidad_base}
                  onChange={(e) => setFormDataProducto({ ...formDataProducto, unidad_base: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                >
                  <option value="" disabled>
                    Seleccione unidad base
                  </option>
                  <option value="Unidad">Unidad(es)</option>
                  <option value="Kg">Kilogramos (Kg)</option>
                  <option value="Gr">Gramos (Gr)</option>
                  <option value="Lt">Litros (Lt)</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Descripción / Categoría (ej. Granos, Carnes, Verduras)"
                value={formDataProducto.descripcion}
                onChange={(e) => setFormDataProducto({ ...formDataProducto, descripcion: e.target.value })}
                style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
              />
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  step="any"
                  placeholder="Cantidad comprada / Stock inicial"
                  value={formDataProducto.stock_actual}
                  onChange={(e) => setFormDataProducto({ ...formDataProducto, stock_actual: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Stock Mínimo de Alerta"
                  value={formDataProducto.stock_minimo}
                  onChange={(e) => setFormDataProducto({ ...formDataProducto, stock_minimo: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '150px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="Nota de compra / remito (opcional)"
                  value={formDataProducto.observacion}
                  onChange={(e) => setFormDataProducto({ ...formDataProducto, observacion: e.target.value })}
                  style={{ flex: 2, minWidth: '180px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
              </div>
              <button
                type="submit"
                style={{ padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Guardar / Sumar Stock
              </button>
            </form>
          </div>

          {/* 5. GESTIÓN DE PERSONAL (EXCLUSIVA DE ADMINISTRADOR) */}
          {usuario.rol === 'administrador' && (
            <div
              style={{
                background: '#1e1e1e',
                padding: '20px',
                borderRadius: '8px',
                marginBottom: '25px',
                border: '1px solid #3b82f6'
              }}
            >
              <h3 style={{ marginTop: 0, color: '#60a5fa' }}>Gestión de Personal (Alta y Listado)</h3>
              {mensajeUser && (
                <p style={{ color: mensajeUser.includes('éxito') ? '#4ade80' : '#ef4444' }}>{mensajeUser}</p>
              )}
              <form
                onSubmit={handleCrearUsuario}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}
              >
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="Nombre"
                    value={formDataUser.name}
                    onChange={(e) => setFormDataUser({ ...formDataUser, name: e.target.value })}
                    required
                    style={{ flex: 1, minWidth: '140px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                  />
                  <input
                    type="text"
                    placeholder="Apellido"
                    value={formDataUser.surname}
                    onChange={(e) => setFormDataUser({ ...formDataUser, surname: e.target.value })}
                    required
                    style={{ flex: 1, minWidth: '140px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                  />
                  <input
                    type="text"
                    placeholder="DNI"
                    value={formDataUser.dni}
                    onChange={(e) => setFormDataUser({ ...formDataUser, dni: e.target.value })}
                    style={{ flex: 1, minWidth: '120px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                  />
                </div>
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={formDataUser.email}
                  onChange={(e) => setFormDataUser({ ...formDataUser, email: e.target.value })}
                  required
                  style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="password"
                  placeholder="Contraseña"
                  value={formDataUser.password}
                  onChange={(e) => setFormDataUser({ ...formDataUser, password: e.target.value })}
                  required
                  style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <select
                  value={formDataUser.rol}
                  onChange={(e) => setFormDataUser({ ...formDataUser, rol: e.target.value })}
                  style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                >
                  <option value="cocinero">Cocinero</option>
                  <option value="nutricionista">Nutricionista</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="administrador">Administrador</option>
                </select>
                <button
                  type="submit"
                  style={{ padding: '10px', background: '#059669', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Crear Personal
                </button>
              </form>

              <h4 style={{ color: '#ccc', borderTop: '1px solid #333', paddingTop: '15px' }}>
                Personal Registrado en el Sistema:
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                {usuariosLista.map((u) => (
                  <div
                    key={u.id_usuario}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: '#2a2a2a',
                      padding: '8px 12px',
                      borderRadius: '4px',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span>
                      <strong>
                        {u.name} {u.surname}
                      </strong>{' '}
                      (DNI: {u.dni || 'N/A'}) - <em>{u.email}</em> [{u.rol.toUpperCase()}]
                    </span>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        onClick={() => handleResetPassword(u.id_usuario, `${u.name} ${u.surname}`)}
                        style={{
                          background: '#d97706',
                          color: '#fff',
                          border: 'none',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.8em',
                          fontWeight: 'bold'
                        }}
                      >
                        Resetear Clave
                      </button>
                      {u.rol !== 'administrador' && (
                        <button
                          onClick={() => handleEliminarUsuario(u.id_usuario)}
                          style={{
                            background: '#dc2626',
                            color: '#fff',
                            border: 'none',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.8em'
                          }}
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* ROL: NUTRICIONISTA                                                    */}
      {/* ===================================================================== */}
      {usuario.rol === 'nutricionista' && (
        <div
          style={{
            background: '#1e1e1e',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '25px',
            border: '1px solid #10b981'
          }}
        >
          <h3 style={{ marginTop: 0, color: '#34d399' }}>Módulo de Nutrición: Prescripción Diaria por Paciente</h3>
          {mensajeMenu && (
            <p style={{ color: mensajeMenu.includes('éxito') ? '#4ade80' : '#ef4444' }}>{mensajeMenu}</p>
          )}
          <form onSubmit={handleCrearMenu} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <select
              value={formDataMenu.id_paciente}
              onChange={(e) => setFormDataMenu({ ...formDataMenu, id_paciente: e.target.value })}
              required
              style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
            >
              <option value="" disabled>
                Seleccione Paciente Internado (Habitación / Cama / Patología)
              </option>
              {pacientes.map((pac) => (
                <option key={pac.id_paciente} value={pac.id_paciente}>
                  {pac.nombre} {pac.apellido} - Hab: {pac.habitacion} Cama: {pac.cama} | Patología: {pac.patologia}{' '}
                  {pac.observaciones ? `(${pac.observaciones})` : ''}
                </option>
              ))}
            </select>

            <select
              value={formDataMenu.nombre_menu}
              onChange={(e) => setFormDataMenu({ ...formDataMenu, nombre_menu: e.target.value })}
              required
              style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
            >
              <option value="" disabled>
                Seleccione Protocolo de Dieta Hospitalaria
              </option>
              <option value="Dieta Hiposódica (Baja en Sodio)">Dieta Hiposódica (Baja en Sodio)</option>
              <option value="Dieta para Diabéticos">Dieta para Diabéticos (Control Glucémico)</option>
              <option value="Dieta Blanda / Gastrointestinal">Dieta Blanda / Gastrointestinal</option>
              <option value="Dieta Celíaca (Libre de TACC)">Dieta Celíaca (Libre de TACC)</option>
              <option value="Dieta Líquida / Post-Operatorio">Dieta Líquida / Post-Operatorio</option>
              <option value="Dieta General">Dieta General / Estandarizada</option>
            </select>

            <input
              type="text"
              placeholder="Detalle del menú del día (Almuerzo / Cena y observaciones)"
              value={formDataMenu.descripcion_dieta}
              onChange={(e) => setFormDataMenu({ ...formDataMenu, descripcion_dieta: e.target.value })}
              required
              style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
            />

            <button
              type="submit"
              style={{ padding: '10px', background: '#059669', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Asignar Dieta del Día al Paciente
            </button>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ROL: COCINERO                                                         */}
      {/* ===================================================================== */}
      {usuario.rol === 'cocinero' && (
        <>
          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #f59e0b'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#fbbf24' }}>Módulo de Cocina: Consumo o Reporte de Merma (Descarte)</h3>
            {mensajeConsumo && (
              <p style={{ color: mensajeConsumo.includes('éxito') ? '#4ade80' : '#ef4444' }}>{mensajeConsumo}</p>
            )}
            <form onSubmit={handleRegistrarConsumo} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <select
                value={formDataConsumo.id_producto}
                onChange={(e) => setFormDataConsumo({ ...formDataConsumo, id_producto: e.target.value })}
                required
                style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
              >
                <option value="" disabled>
                  Seleccione insumo del inventario
                </option>
                {productos.map((p) => (
                  <option key={p.id_producto} value={p.id_producto}>
                    {p.nombre_producto} (Stock Actual: {p.stock_actual} {p.unidad_base})
                  </option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  step="any"
                  placeholder="Cantidad"
                  value={formDataConsumo.cantidad_consumida}
                  onChange={(e) => setFormDataConsumo({ ...formDataConsumo, cantidad_consumida: e.target.value })}
                  required
                  style={{ flex: 2, minWidth: '150px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <select
                  value={formDataConsumo.unidad_consumo}
                  onChange={(e) => setFormDataConsumo({ ...formDataConsumo, unidad_consumo: e.target.value })}
                  required
                  style={{ flex: 1, minWidth: '130px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                >
                  <option value="" disabled>
                    Unidad
                  </option>
                  <option value="Unidad">Unidad(es)</option>
                  <option value="Kg">Kilogramos (Kg)</option>
                  <option value="Gr">Gramos (Gr)</option>
                  <option value="Lt">Litros (Lt)</option>
                </select>
              </div>

              <select
                value={formDataConsumo.motivo}
                onChange={(e) => setFormDataConsumo({ ...formDataConsumo, motivo: e.target.value })}
                required
                style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
              >
                <option value="Preparación en cocina">Preparación de Menú Diario</option>
                <option value="MERMA / DESCARTE: Producto Dañado o con Plagas (ej. gorgojos)">
                  MERMA / DESCARTE: Dañado o con Plagas (Ej. Gorgojos)
                </option>
              </select>

              <button
                type="submit"
                style={{ padding: '10px', background: '#d97706', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Procesar Operación
              </button>
            </form>
          </div>

          <div
            style={{
              background: '#1e1e1e',
              padding: '20px',
              borderRadius: '8px',
              marginBottom: '25px',
              border: '1px solid #ef4444'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#f87171' }}>Solicitar Insumos / Reportar Faltante al Administrador</h3>
            {mensajeReporte && (
              <p style={{ color: mensajeReporte.includes('enviado') ? '#4ade80' : '#ef4444' }}>{mensajeReporte}</p>
            )}
            <form onSubmit={handleEnviarReporte} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Producto que falta o se necesita (ej. Aceite, Pollo, Sal)"
                  value={formDataReporte.producto_solicitado}
                  onChange={(e) => setFormDataReporte({ ...formDataReporte, producto_solicitado: e.target.value })}
                  required
                  style={{ flex: 2, minWidth: '180px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <input
                  type="text"
                  placeholder="Cantidad aproximada (ej. 10 Kg)"
                  value={formDataReporte.cantidad_necesaria}
                  onChange={(e) => setFormDataReporte({ ...formDataReporte, cantidad_necesaria: e.target.value })}
                  style={{ flex: 1, minWidth: '130px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                />
                <select
                  value={formDataReporte.urgencia}
                  onChange={(e) => setFormDataReporte({ ...formDataReporte, urgencia: e.target.value })}
                  style={{ flex: 1, minWidth: '130px', padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
                >
                  <option value="Normal">Prioridad Normal</option>
                  <option value="Urgente">¡Urgente para hoy!</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Observación adicional para el administrador (opcional)"
                value={formDataReporte.observacion}
                onChange={(e) => setFormDataReporte({ ...formDataReporte, observacion: e.target.value })}
                style={{ padding: '10px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '4px' }}
              />
              <button
                type="submit"
                style={{ padding: '10px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Enviar Reporte al Administrador
              </button>
            </form>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* MENÚS PLANIFICADOS DEL DÍA                                            */}
      {/* ===================================================================== */}
      <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '8px' }}>
        Menús Planificados del Día (Por Paciente):
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '15px',
          marginTop: '15px',
          marginBottom: '30px'
        }}
      >
        {menus.length === 0 ? (
          <p style={{ color: '#888' }}>No hay menús registrados en el sistema.</p>
        ) : (
          menus.map((m) => (
            <div
              key={m.id_menu}
              style={{
                background: '#1e1e1e',
                padding: '15px',
                borderRadius: '6px',
                border: '1px solid #333',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                {m.Paciente ? (
                  <div
                    style={{
                      background: '#2a2a2a',
                      padding: '8px',
                      borderRadius: '4px',
                      marginBottom: '10px',
                      borderLeft: '3px solid #8b5cf6'
                    }}
                  >
                    <strong style={{ color: '#c4b5fd', display: 'block' }}>
                      Paciente: {m.Paciente.nombre} {m.Paciente.apellido}
                    </strong>
                    <span style={{ fontSize: '0.85em', color: '#ddd' }}>
                      Habitación: <strong>{m.Paciente.habitacion}</strong> | Cama: <strong>{m.Paciente.cama}</strong>
                    </span>
                    <div style={{ fontSize: '0.8em', color: '#aaa' }}>Categoría: {m.Paciente.patologia}</div>
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#2a2a2a',
                      padding: '6px 8px',
                      borderRadius: '4px',
                      marginBottom: '10px',
                      fontSize: '0.85em',
                      color: '#aaa'
                    }}
                  >
                    Menú General / Sin paciente asignado
                  </div>
                )}

                <h4 style={{ margin: '0 0 5px 0', color: '#34d399' }}>{m.nombre_menu}</h4>
                <p style={{ margin: '4px 0', color: '#ccc', fontSize: '0.9em' }}>{m.descripcion_dieta}</p>
              </div>

              {(usuario.rol === 'nutricionista' || esGestorOperativo) && (
                <button
                  onClick={() => handleEliminarMenu(m.id_menu)}
                  style={{
                    marginTop: '12px',
                    background: '#dc2626',
                    color: '#fff',
                    border: 'none',
                    padding: '6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '0.85em'
                  }}
                >
                  Actualizar / Eliminar Dieta
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* ===================================================================== */}
      {/* INVENTARIO ACTUAL EN STOCK                                            */}
      {/* ===================================================================== */}
      <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '8px' }}>Inventario Actual en Stock:</h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '15px',
          marginTop: '15px',
          marginBottom: '35px'
        }}
      >
        {productos.length === 0 ? (
          <p style={{ color: '#888' }}>No hay productos cargados en el stock.</p>
        ) : (
          productos.map((p) => (
            <div
              key={p.id_producto}
              style={{
                background: '#1e1e1e',
                padding: '15px',
                borderRadius: '6px',
                border: '1px solid #333',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 4px 0', color: '#60a5fa' }}>{p.nombre_producto}</h4>
                <p style={{ margin: '0 0 8px 0', color: '#888', fontSize: '0.8em', fontStyle: 'italic' }}>
                  {p.descripcion || 'Sin categoría'}
                </p>
                <div
                  style={{
                    marginTop: '10px',
                    paddingTop: '8px',
                    borderTop: '1px dashed #444',
                    fontSize: '0.85em',
                    color: '#aaa',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <span style={{ color: parseFloat(p.stock_actual) <= parseFloat(p.stock_minimo) ? '#f87171' : '#4ade80' }}>
                    Stock Actual: <strong>{p.stock_actual} {p.unidad_base}</strong>
                  </span>
                  <span>
                    Stock Mínimo: <strong>{p.stock_minimo} {p.unidad_base}</strong>
                  </span>
                </div>
              </div>

              {esGestorOperativo && (
                <button
                  onClick={() => handleEliminarProducto(p.id_producto, p.nombre_producto)}
                  style={{
                    marginTop: '12px',
                    background: '#991b1b',
                    color: '#fecaca',
                    border: 'none',
                    padding: '6px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.8em',
                    fontWeight: 'bold'
                  }}
                >
                  Eliminar Producto
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* ===================================================================== */}
      {/* HISTORIAL Y RESÚMENES DE CONSUMO / MERMA (DIARIO Y MENSUAL)           */}
      {/* ===================================================================== */}
      <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '8px', color: '#fbbf24' }}>
        Consumos y Mermas — Resumen Diario y Mensual e Historial:
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '15px', marginTop: '15px', marginBottom: '20px' }}>
        <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #f59e0b' }}>
          <h4 style={{ marginTop: 0, color: '#fde68a' }}>Resumen por Día</h4>
          {resumenConsumoDiario.length === 0 ? (
            <p style={{ color: '#888', fontSize: '0.85em' }}>Sin movimientos diarios registrados.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {resumenConsumoDiario.map((d) => (
                <div key={d.fecha} style={{ background: '#2a2a2a', padding: '8px 12px', borderRadius: '4px', fontSize: '0.85em' }}>
                  <strong>Día: {d.fecha}</strong> ({d.total_operaciones} op.) — Consumo: <strong>{d.total_consumo}</strong> | Merma: <strong style={{ color: '#f87171' }}>{d.total_merma}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #f59e0b' }}>
          <h4 style={{ marginTop: 0, color: '#fde68a' }}>Resumen por Mes</h4>
          {resumenConsumoMensual.length === 0 ? (
            <p style={{ color: '#888', fontSize: '0.85em' }}>Sin movimientos mensuales registrados.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {resumenConsumoMensual.map((m) => (
                <div key={m.mes} style={{ background: '#2a2a2a', padding: '8px 12px', borderRadius: '4px', fontSize: '0.85em' }}>
                  <strong>Mes: {m.mes}</strong> ({m.total_operaciones} op.) — Consumo: <strong>{m.total_consumo}</strong> | Merma: <strong style={{ color: '#f87171' }}>{m.total_merma}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #333', marginBottom: '35px', maxHeight: '240px', overflowY: 'auto' }}>
        <h4 style={{ marginTop: 0, color: '#e5e7eb' }}>Historial Detallado de Consumo / Merma</h4>
        {consumosHistorial.length === 0 ? (
          <p style={{ color: '#888', fontSize: '0.85em' }}>No hay consumos ni mermas registradas.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {consumosHistorial.map((c) => (
              <div key={c.id_consumo} style={{ background: '#2a2a2a', padding: '8px 12px', borderRadius: '4px', fontSize: '0.85em' }}>
                <strong>{c.Producto?.nombre_producto || `Producto #${c.id_producto}`}</strong> —{' '}
                <strong style={{ color: '#fbbf24' }}>
                  {c.cantidad_consumida} {c.unidad_consumo}
                </strong>{' '}
                | Motivo: <em>{c.motivo}</em> | Fecha: {new Date(c.fecha_consumo || c.createdAt).toLocaleString()}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* COMPRAS Y AUDITORÍA (ADMINISTRADOR Y SUPERVISOR)                      */}
      {/* ===================================================================== */}
      {esGestorOperativo && (
        <>
          <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '8px', color: '#60a5fa' }}>
            Compras de Stock — Resumen Mensual e Historial:
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '15px', marginTop: '15px', marginBottom: '35px' }}>
            <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #3b82f6' }}>
              <h4 style={{ marginTop: 0, color: '#93c5fd' }}>Resumen Mensual de Compras</h4>
              {resumenComprasMensual.length === 0 ? (
                <p style={{ color: '#888', fontSize: '0.85em' }}>Sin compras registradas aún.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                  {resumenComprasMensual.map((rm) => (
                    <div key={rm.mes} style={{ background: '#2a2a2a', padding: '10px 12px', borderRadius: '4px', fontSize: '0.85em' }}>
                      <strong>Mes {rm.mes}</strong> — {rm.total_compras} ingreso(s)
                      <ul style={{ margin: '6px 0 0', paddingLeft: '18px', color: '#cbd5e1' }}>
                        {rm.items.map((it, idx) => (
                          <li key={idx}>
                            {it.nombre_producto}: <strong>{it.cantidad_total} {it.unidad_base}</strong> ({it.operaciones} op.)
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #333' }}>
              <h4 style={{ marginTop: 0, color: '#e5e7eb' }}>Historial de Compras / Ingresos</h4>
              {comprasHistorial.length === 0 ? (
                <p style={{ color: '#888', fontSize: '0.85em' }}>Sin registros en el historial de compras.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                  {comprasHistorial.map((comp) => (
                    <div key={comp.id_compra} style={{ background: '#2a2a2a', padding: '8px 12px', borderRadius: '4px', fontSize: '0.85em' }}>
                      <strong>{comp.Producto?.nombre_producto || `Producto #${comp.id_producto}`}</strong>:{' '}
                      <strong style={{ color: '#4ade80' }}>
                        +{comp.cantidad_ingresada} {comp.unidad_base}
                      </strong>{' '}
                      — {comp.observacion || 'Ingreso de stock'}
                      <div style={{ color: '#9ca3af', fontSize: '0.8em' }}>
                        Por: {comp.usuario ? `${comp.usuario.name} ${comp.usuario.surname} (${comp.usuario.rol})` : 'Sistema'} |{' '}
                        {new Date(comp.fecha_compra || comp.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <h3 style={{ borderBottom: '1px solid #333', paddingBottom: '8px', color: '#c084fc' }}>
            Auditoría de Cambios (Administrador y Supervisor):
          </h3>
          <div style={{ background: '#1e1e1e', padding: '15px', borderRadius: '6px', border: '1px solid #a855f7', marginTop: '15px', maxHeight: '280px', overflowY: 'auto' }}>
            {auditoriaLista.length === 0 ? (
              <p style={{ color: '#888', fontSize: '0.85em' }}>Aún no hay eventos registrados en auditoría.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {auditoriaLista.map((aud) => (
                  <div key={aud.id_auditoria} style={{ background: '#2a2a2a', padding: '10px 12px', borderRadius: '4px', fontSize: '0.85em', borderLeft: '3px solid #a855f7' }}>
                    <div>
                      <span style={{ color: '#d8b4fe', fontWeight: 'bold' }}>[{aud.modulo}]</span>{' '}
                      <strong>{aud.accion}</strong> — <span style={{ color: '#e5e7eb' }}>{aud.detalle}</span>
                    </div>
                    <div style={{ color: '#9ca3af', fontSize: '0.8em', marginTop: '3px' }}>
                      Responsable: <strong>{aud.nombre_usuario}</strong> ({aud.rol_usuario}) |{' '}
                      {new Date(aud.fecha_evento || aud.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default App;