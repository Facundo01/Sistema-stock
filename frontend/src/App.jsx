import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';
import CentroAyuda from './CentroAyuda';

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
import './index.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function App() {
  const [usuario, setUsuario] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  
  // Listados sincronizados con el backend
  
  // --- AUTENTICACIÓN Y SESIÓN ---
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [usuarioActual, setUsuarioActual] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario')) || null;
    } catch {
      return null;
    }
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [modoBD, setModoBD] = useState('NUBE');

  // --- NAVEGACIÓN Y FEEDBACK ---
  const [tabActiva, setTabActiva] = useState('inicio');
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const [cargando, setCargando] = useState(false);
  const [mostrarAyudaF1, setMostrarAyudaF1] = useState(false);
  const [busquedaAyuda, setBusquedaAyuda] = useState('');

  // --- DATOS DEL SISTEMA ---
  const [productos, setProductos] = useState([]);
  const [comprasData, setComprasData] = useState({ compras: [], resumenMensual: [] });
  const [consumosData, setConsumosData] = useState({ consumos: [], resumenDiario: [], resumenMensual: [] });
  const [pacientes, setPacientes] = useState([]);
  const [menus, setMenus] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [auditorias, setAuditorias] = useState([]);
  const [usuariosLista, setUsuariosLista] = useState([]);

  // --- BUSCADORES Y FILTROS ---
  const [buscarProducto, setBuscarProducto] = useState('');
  const [filtroCatProducto, setFiltroCatProducto] = useState('TODAS');
  const [buscarPaciente, setBuscarPaciente] = useState('');
  const [verPacientesAlta, setVerPacientesAlta] = useState(false);
  const [filtroEstadoMenu, setFiltroEstadoMenu] = useState('TODOS');
  const [filtroCatAuditoria, setFiltroCatAuditoria] = useState('TODAS');
  const [buscarUsuario, setBuscarUsuario] = useState('');

  // --- FORMULARIO PRODUCTO / LOTE FIFO ---
  const [prodForm, setProdForm] = useState({
    nombre_producto: '',
    categoria: 'INDUSTRIAL',
    descripcion: '',
    unidad_base: 'kg',
    stock_minimo: 5,
    cantidad_ingresada: '',
    numero_lote: '',
    fecha_vencimiento: '',
    es_natural_sin_vencimiento: false,
    proveedor_origen: '',
    observacion: '',
  });

  // --- FORMULARIO CONSUMO / MERMA MANUAL ---
  const [consumoForm, setConsumoForm] = useState({
    id_producto: '',
    cantidad_consumida: '',
    unidad_consumo: 'kg',
    motivo: 'Preparación en cocina',
  });

  // --- FORMULARIO REPORTE MANUAL ---
  const [reporteForm, setReporteForm] = useState({
    producto_solicitado: '',
    cantidad_necesaria: '',
    urgencia: 'MEDIA',
    observacion: '',
  });

  // --- FORMULARIO PACIENTE + ACOMPAÑANTE ---
  const [pacienteEditandoId, setPacienteEditandoId] = useState(null);
  const [pacienteForm, setPacienteForm] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    celular: '',
    patologia: 'General',
    observaciones: '',
    habitacion: '',
    cama: '',
    acompanante: '',
    acompanante_dni: '',
    acompanante_celular: '',
    acompanante_parentesco: '',
  });
  const [historialPacienteModal, setHistorialPacienteModal] = useState(null);

  // --- FORMULARIO RECETA DEL NUTRICIONISTA ---
  const [menuForm, setMenuForm] = useState({
    id_paciente: '',
    fecha_menu: new Date().toISOString().slice(0, 10),
    turno_comida: 'ALMUERZO',
    nombre_menu: '',
    descripcion_dieta: '',
  });
  const [ingredienteTemp, setIngredienteTemp] = useState({
    id_producto: '',
    cantidad_ingrediente: '',
    unidad_medida: 'g',
    preparacion_nota: '',
  });
  const [ingredientesReceta, setIngredientesReceta] = useState([]);

  // --- FORMULARIO MI CUENTA (ESTILO RED SOCIAL) ---
  const [perfilForm, setPerfilForm] = useState({
    name: '',
    surname: '',
    dni: '',
    celular: '',
    matricula: '',
    avatar_color: '#2563eb',
  });
  const [passForm, setPassForm] = useState({
    password_actual: '',
    password_nueva: '',
    password_confirmar: '',
  });

  // --- FORMULARIO ADMIN USUARIOS ---
  const [usuarioEditandoId, setUsuarioEditandoId] = useState(null);
  const [nuevoUsuarioForm, setNuevoUsuarioForm] = useState({
    name: '',
    surname: '',
    dni: '',
    celular: '',
    matricula: '',
    email: '',
    password: '',
    rol: 'cocinero',
  });
  const [resetPassModal, setResetPassModal] = useState({ abierto: false, user: null, password_temporal: '' });

  const notificar = (texto, tipo = 'ok') => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 6000);
  };

  const authHeaders = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token]
  );

  // Atajo global F1 para Ayuda Contextual y Esc para cerrar modales
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setMostrarAyudaF1((prev) => !prev);
      } else if (e.key === 'Escape') {
        setMostrarAyudaF1(false);
        setHistorialPacienteModal(null);
        setResetPassModal({ abierto: false, user: null, password_temporal: '' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Verifica estado de la base de datos (NUBE vs LOCAL)
  const consultarEstadoSistema = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/sistema/estado`);
      setModoBD(res.data.modo_bd || 'NUBE');
    } catch {
      setModoBD('LOCAL');
    }
  }, []);

  useEffect(() => {
    consultarEstadoSistema();
  }, [consultarEstadoSistema]);

  // Carga inicial de datos al autenticar
  const cargarDatosGenerales = useCallback(async () => {
    if (!token || !usuarioActual) return;
    try {
      const [resProd, resPac, resMenus, resRep, resCons] = await Promise.all([
        axios.get(`${API_URL}/productos`, authHeaders()),
        axios.get(`${API_URL}/pacientes?incluir_altas=${verPacientesAlta}`, authHeaders()),
        axios.get(`${API_URL}/menus`, authHeaders()),
        axios.get(`${API_URL}/reportes`, authHeaders()),
        axios.get(`${API_URL}/consumos`, authHeaders()),
      ]);
      setProductos(resProd.data);
      setPacientes(resPac.data);
      setMenus(resMenus.data);
      setReportes(resRep.data);
      setConsumosData(resCons.data);

      if (['administrador', 'supervisor'].includes(usuarioActual.rol)) {
        const [resComp, resAud] = await Promise.all([
          axios.get(`${API_URL}/productos/compras`, authHeaders()),
          axios.get(`${API_URL}/auditoria?categoria=${filtroCatAuditoria}`, authHeaders()),
        ]);
        setComprasData(resComp.data);
        setAuditorias(resAud.data);
      }

      if (usuarioActual.rol === 'administrador') {
        const resUsers = await axios.get(`${API_URL}/usuarios`, authHeaders());
        setUsuariosLista(resUsers.data);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        cerrarSesion();
      }
    }
  }, [token, usuarioActual, authHeaders, verPacientesAlta, filtroCatAuditoria]);

  useEffect(() => {
    if (token && usuarioActual) {
      setPerfilForm({
        name: usuarioActual.name || '',
        surname: usuarioActual.surname || '',
        dni: usuarioActual.dni || '',
        celular: usuarioActual.celular || '',
        matricula: usuarioActual.matricula || '',
        avatar_color: usuarioActual.avatar_color || '#2563eb',
      });
      if (usuarioActual.debe_cambiar_password) {
        setTabActiva('mi-cuenta');
      } else if (usuarioActual.rol === 'cocinero') {
        setTabActiva('cocina');
      } else if (usuarioActual.rol === 'nutricionista') {
        setTabActiva('nutricion');
      } else {
        setTabActiva('inventario');
      }
      cargarDatosGenerales();
    }
  }, []);
  useEffect(() =>{
    const abrirConF1 = (e) => {
      if (e.key==='F1'){ e.reventDefault(); setAyudaAbierta(true);}
      };
      window.addEventListener('keydown', abrirConF1);
      return () => window.removeEventListener('keydown', abrirConF1);
      }, []);
    

  // --- LOGIN / LOGOUT ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setCargando(true);
    try {
      const res = await axios.post(`${API_URL}/usuarios/login`, loginForm);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('usuario', JSON.stringify(res.data.usuario));
      setToken(res.data.token);
      setUsuarioActual(res.data.usuario);
      consultarEstadoSistema();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al iniciar sesión.', 'error');
    } finally {
      setCargando(false);
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setToken('');
    setUsuarioActual(null);
  };

  // --- ACCIONES INVENTARIO FIFO ---
  const handleGuardarProductoFIFO = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/productos`, prodForm, authHeaders());
      notificar(res.data.mensaje, 'ok');
      setProdForm({
        nombre_producto: '',
        categoria: 'INDUSTRIAL',
        descripcion: '',
        unidad_base: 'kg',
        stock_minimo: 5,
        cantidad_ingresada: '',
        numero_lote: '',
        fecha_vencimiento: '',
        es_natural_sin_vencimiento: false,
        proveedor_origen: '',
        observacion: '',
      });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al guardar ingreso FIFO.', 'error');
    }
  };

  const handleEliminarProducto = async (id, nombre) => {
    if (!window.confirm(`¿Eliminar "${nombre}" del inventario?`)) return;
    try {
      const res = await axios.delete(`${API_URL}/productos/${id}`, authHeaders());
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'No se pudo eliminar el producto.', 'error');
    }
  };

  // --- ACCIONES NUTRICIONISTA (RECETARIO) ---
  const agregarIngredienteAReceta = () => {
    if (!ingredienteTemp.id_producto || !ingredienteTemp.cantidad_ingrediente || Number(ingredienteTemp.cantidad_ingrediente) <= 0) {
      return notificar('Elegí un producto y una cantidad válida para la receta.', 'warn');
    }
    const prod = productos.find((p) => p.id_producto === Number(ingredienteTemp.id_producto));
    if (!prod) return;

    setIngredientesReceta((prev) => [
      ...prev,
      {
        id_producto: prod.id_producto,
        nombre_producto: prod.nombre_producto,
        cantidad_ingrediente: Number(ingredienteTemp.cantidad_ingrediente),
        unidad_medida: ingredienteTemp.unidad_medida,
        preparacion_nota: ingredienteTemp.preparacion_nota,
      },
    ]);
    setIngredienteTemp({ id_producto: '', cantidad_ingrediente: '', unidad_medida: 'g', preparacion_nota: '' });
  };

  const handleCrearMenuReceta = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(
        `${API_URL}/menus`,
        { ...menuForm, ingredientes: ingredientesReceta },
        authHeaders()
      );
      notificar(res.data.mensaje, 'ok');
      setMenuForm({
        id_paciente: '',
        fecha_menu: new Date().toISOString().slice(0, 10),
        turno_comida: 'ALMUERZO',
        nombre_menu: '',
        descripcion_dieta: '',
      });
      setIngredientesReceta([]);
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al asignar el menú.', 'error');
    }
  };

  const handleEliminarMenu = async (id) => {
    if (!window.confirm('¿Eliminar este menú pendiente?')) return;
    try {
      const res = await axios.delete(`${API_URL}/menus/${id}`, authHeaders());
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al eliminar el menú.', 'error');
    }
  };

  // --- ACCIONES COCINA (DESPACHO FIFO + ALERTA + CONSUMO MANUAL) ---
  const handleDespacharMenu = async (id_menu) => {
    try {
      const res = await axios.put(`${API_URL}/menus/${id_menu}/despachar`, {}, authHeaders());
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'No se pudo despachar el menú.', 'error');
    }
  };

  const handleAlertarFaltanteMenu = async (id_menu) => {
    try {
      const res = await axios.post(`${API_URL}/menus/${id_menu}/reportar-faltantes`, {}, authHeaders());
      notificar(res.data.mensaje, 'warn');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al enviar alerta de faltante.', 'error');
    }
  };

  const handleRegistrarConsumoManual = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/consumos`, consumoForm, authHeaders());
      notificar(res.data.mensaje, 'ok');
      setConsumoForm({ id_producto: '', cantidad_consumida: '', unidad_consumo: 'kg', motivo: 'Preparación en cocina' });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al registrar salida de stock.', 'error');
    }
  };

  const handleCrearReporteManual = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/reportes`, reporteForm, authHeaders());
      notificar('Alerta de faltante enviada al Supervisor y Administrador.', 'warn');
      setReporteForm({ producto_solicitado: '', cantidad_necesaria: '', urgencia: 'MEDIA', observacion: '' });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al crear reporte.', 'error');
    }
  };

  const handleResolverReporte = async (id) => {
    try {
      await axios.put(`${API_URL}/reportes/${id}/resolver`, {}, authHeaders());
      notificar('Reporte marcado como resuelto.', 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al resolver reporte.', 'error');
    }
  };

  // --- ACCIONES PACIENTES Y HISTORIAL MÉDICO ---
  const handleGuardarPaciente = async (e) => {
    e.preventDefault();
    try {
      if (pacienteEditandoId) {
        const res = await axios.put(`${API_URL}/pacientes/${pacienteEditandoId}`, pacienteForm, authHeaders());
        notificar(res.data.mensaje, 'ok');
      } else {
        const res = await axios.post(`${API_URL}/pacientes`, pacienteForm, authHeaders());
        notificar(res.data.mensaje, 'ok');
      }
      setPacienteEditandoId(null);
      setPacienteForm({
        nombre: '',
        apellido: '',
        dni: '',
        celular: '',
        patologia: 'General',
        observaciones: '',
        habitacion: '',
        cama: '',
        acompanante: '',
        acompanante_dni: '',
        acompanante_celular: '',
        acompanante_parentesco: '',
      });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al guardar ficha del paciente.', 'error');
    }
  };

  const cargarPacienteParaEditar = (p) => {
    setPacienteEditandoId(p.id_paciente);
    setPacienteForm({
      nombre: p.nombre || '',
      apellido: p.apellido || '',
      dni: p.dni || '',
      celular: p.celular || '',
      patologia: p.patologia || 'General',
      observaciones: p.observaciones || '',
      habitacion: p.habitacion || '',
      cama: p.cama || '',
      acompanante: p.acompanante || '',
      acompanante_dni: p.acompanante_dni || '',
      acompanante_celular: p.acompanante_celular || '',
      acompanante_parentesco: p.acompanante_parentesco || '',
    });
  };

  const handleDarAltaPaciente = async (p) => {
    if (!window.confirm(`¿Registrar alta médica de ${p.nombre} ${p.apellido}? Su historial médico quedará archivado.`)) return;
    try {
      const res = await axios.delete(`${API_URL}/pacientes/${p.id_paciente}`, authHeaders());
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al registrar alta médica.', 'error');
    }
  };

  const verHistorialMedico = async (id_paciente) => {
    try {
      const res = await axios.get(`${API_URL}/pacientes/${id_paciente}/historial`, authHeaders());
      setHistorialPacienteModal(res.data);
    } catch (error) {
      notificar('No se pudo cargar el historial médico.', 'error');
    }
  };

  // --- ACCIONES MI CUENTA (ESTILO RED SOCIAL) Y ADMIN USUARIOS ---
  const handleActualizarMiPerfil = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(`${API_URL}/usuarios/mi-perfil`, perfilForm, authHeaders());
      const actualizado = { ...usuarioActual, ...res.data.usuario };
      setUsuarioActual(actualizado);
      localStorage.setItem('usuario', JSON.stringify(actualizado));
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al actualizar tu perfil.', 'error');
    }
  };

  const handleCambiarMiPassword = async (e) => {
    e.preventDefault();
    if (passForm.password_nueva !== passForm.password_confirmar) {
      return notificar('La nueva contraseña y su confirmación no coinciden.', 'error');
    }
    try {
      const res = await axios.put(
        `${API_URL}/usuarios/mi-password`,
        { password_actual: passForm.password_actual, password_nueva: passForm.password_nueva },
        authHeaders()
      );
      const actualizado = { ...usuarioActual, debe_cambiar_password: false };
      setUsuarioActual(actualizado);
      localStorage.setItem('usuario', JSON.stringify(actualizado));
      setPassForm({ password_actual: '', password_nueva: '', password_confirmar: '' });
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al cambiar la contraseña.', 'error');
    }
  };

  const handleGuardarUsuarioAdmin = async (e) => {
    e.preventDefault();
    try {
      if (usuarioEditandoId) {
        const res = await axios.put(`${API_URL}/usuarios/${usuarioEditandoId}`, nuevoUsuarioForm, authHeaders());
        notificar(res.data.mensaje, 'ok');
      } else {
        const res = await axios.post(`${API_URL}/usuarios/registro`, nuevoUsuarioForm, authHeaders());
        notificar(res.data.mensaje, 'ok');
      }
      setUsuarioEditandoId(null);
      setNuevoUsuarioForm({ name: '', surname: '', dni: '', celular: '', matricula: '', email: '', password: '', rol: 'cocinero' });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al guardar usuario.', 'error');
    }
  };

  const handleResetearPasswordAdmin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(
        `${API_URL}/usuarios/${resetPassModal.user.id_usuario}/reset-password`,
        { password_temporal: resetPassModal.password_temporal },
        authHeaders()
      );
      notificar(res.data.mensaje, 'ok');
      setResetPassModal({ abierto: false, user: null, password_temporal: '' });
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'Error al resetear contraseña.', 'error');
    }
  };

  const handleEliminarUsuarioAdmin = async (u) => {
    if (!window.confirm(`¿Eliminar definitivamente la cuenta de ${u.name} ${u.surname}?`)) return;
    try {
      const res = await axios.delete(`${API_URL}/usuarios/${u.id_usuario}`, authHeaders());
      notificar(res.data.mensaje, 'ok');
      cargarDatosGenerales();
    } catch (error) {
      notificar(error.response?.data?.mensaje || 'No se pudo eliminar el usuario.', 'error');
    }
  };

  // --- FILTROS EN MEMORIA PARA BÚSQUEDAS INSTANTÁNEAS ---
  const productosFiltrados = productos.filter((p) => {
    const matchTexto =
      p.nombre_producto.toLowerCase().includes(buscarProducto.toLowerCase()) ||
      (p.descripcion || '').toLowerCase().includes(buscarProducto.toLowerCase()) ||
      (p.lotes || []).some((l) => l.numero_lote.toLowerCase().includes(buscarProducto.toLowerCase()));
    const matchCat = filtroCatProducto === 'TODAS' || p.categoria === filtroCatProducto;
    return matchTexto && matchCat;
  });

  const pacientesFiltrados = pacientes.filter((p) => {
    const q = buscarPaciente.toLowerCase();
    return (
      `${p.nombre} ${p.apellido}`.toLowerCase().includes(q) ||
      (p.dni || '').toLowerCase().includes(q) ||
      (p.patologia || '').toLowerCase().includes(q) ||
      (p.habitacion || '').toLowerCase().includes(q) ||
      (p.acompanante || '').toLowerCase().includes(q)
    );
  });

  const menusFiltrados = menus.filter((m) =>
    filtroEstadoMenu === 'TODOS' ? true : m.estado === filtroEstadoMenu
  );

  const usuariosFiltrados = usuariosLista.filter((u) => {
    const q = buscarUsuario.toLowerCase();
    return (
      `${u.name} ${u.surname}`.toLowerCase().includes(q) ||
      (u.dni || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.rol || '').toLowerCase().includes(q)
    );
  });

  // --- PANTALLA DE LOGIN ---
  if (!token || !usuarioActual) {
    return (
      <div className="login-wrapper">
        <div className="login-card">
          <div className="login-brand">
            <div className="login-logo">H+</div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Stock Hospitalario & Nutrición</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
              Gestión FIFO, Dietética Clínica y Control de Cocina
            </p>
            <div style={{ marginTop: '0.75rem' }}>
              <span className={`db-badge ${modoBD === 'NUBE' ? 'nube' : 'local'}`}>
                ● Base de Datos: {modoBD === 'NUBE' ? 'Supabase (Nube)' : 'PostgreSQL (Local)'}
              </span>
            </div>
          </div>

          {mensaje.texto && <div className={`toast-banner ${mensaje.tipo}`}>{mensaje.texto}</div>}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Correo electrónico institucional</label>
              <input
                type="email"
                required
                placeholder="ej. admin@hospital.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={cargando}>
              {cargando ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
          </form>

          <div style={{ marginTop: '1.25rem', padding: '0.85rem', background: 'var(--bg-soft)', borderRadius: '12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <strong>Cuentas rápidas de prueba (clave: 123):</strong>
            <div>• Admin: admin@hospital.com</div>
            <div>• Supervisor: supervisor@hospital.com</div>
            <div>• Nutricionista: nutricionista@hospital.com</div>
            <div>• Cocinero: cocinero@hospital.com</div>
          </div>
        </div>
      </div>
    );
  }

  const esAdmin = usuarioActual.rol === 'administrador';
  const esSupervisor = usuarioActual.rol === 'supervisor';
  const esAdminOSup = esAdmin || esSupervisor;
  const esNutricionista = usuarioActual.rol === 'nutricionista';
  const esCocinero = usuarioActual.rol === 'cocinero';

  const stockBajoCount = productos.filter((p) => Number(p.stock_actual) <= Number(p.stock_minimo)).length;
  const menusPendientesCount = menus.filter((m) => m.estado === 'PENDIENTE').length;

  return (
    <div className="app-shell">
      {/* BARRA SUPERIOR */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-pill">
            <div className="brand-dot">H+</div>
            <span>Stock Hospital</span>
          </div>
          <span className={`db-badge ${modoBD === 'NUBE' ? 'nube' : 'local'}`}>
            ● {modoBD === 'NUBE' ? 'NUBE (Supabase)' : 'LOCAL (Offline)'}
          </span>
        </div>

        <div className="topbar-right">
          <button className="btn btn-ghost btn-sm" onClick={() => setAyudaAbierta(true)} title="Presioná F1 en cualquier momento">
            ❓ Ayuda (F1)
          </button>

          <div className="profile-chip" onClick={() => setTabActiva('mi-cuenta')} title="Editar mi cuenta y contraseña">
            <div className="avatar-circle" style={{ background: usuarioActual.avatar_color || '#2563eb' }}>
              {(usuarioActual.name?.[0] || 'U') + (usuarioActual.surname?.[0] || '')}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                {usuarioActual.name} {usuarioActual.surname}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                {usuarioActual.rol}
              </div>
            </div>
          </div>

          <button className="btn btn-danger btn-sm" onClick={cerrarSesion}>
            Salir
          </button>
        </div>
      </header>

      {/* PESTAÑAS DINÁMICAS POR ROL */}
      <nav className="nav-tabs">
        <button className={`nav-tab ${tabActiva === 'inventario' ? 'active' : ''}`} onClick={() => setTabActiva('inventario')}>
          📦 Inventario FIFO ({productos.length})
        </button>

        {(esNutricionista || esAdminOSup) && (
          <button className={`nav-tab ${tabActiva === 'nutricion' ? 'active' : ''}`} onClick={() => setTabActiva('nutricion')}>
            🥗 Menús & Recetas Clínicas
          </button>
        )}

        {(esCocinero || esAdminOSup) && (
          <button className={`nav-tab ${tabActiva === 'cocina' ? 'active' : ''}`} onClick={() => setTabActiva('cocina')}>
            🍳 Cocina & Despacho ({menusPendientesCount})
          </button>
        )}

        <button className={`nav-tab ${tabActiva === 'pacientes' ? 'active' : ''}`} onClick={() => setTabActiva('pacientes')}>
          🏥 Pacientes & Historial ({pacientes.length})
        </button>

        {esAdminOSup && (
          <button className={`nav-tab ${tabActiva === 'reportes-auditoria' ? 'active' : ''}`} onClick={() => setTabActiva('reportes-auditoria')}>
            📊 Compras, Alertas ({reportes.length}) & Auditoría
          </button>
        )}

        {esAdmin && (
          <button className={`nav-tab ${tabActiva === 'usuarios' ? 'active' : ''}`} onClick={() => setTabActiva('usuarios')}>
            👥 Personal & Roles ({usuariosLista.length})
          </button>
        )}

        <button className={`nav-tab ${tabActiva === 'mi-cuenta' ? 'active' : ''}`} onClick={() => setTabActiva('mi-cuenta')}>
          👤 Mi Cuenta
        </button>
      </nav>

      {/* CONTENIDO PRINCIPAL */}
      <main className="main-container">
        {usuarioActual.debe_cambiar_password && (
          <div className="toast-banner warn">
            <span>
              ⚠️ Estás usando una contraseña temporal asignada por el Administrador. Por seguridad, cambiala ahora desde la sección <strong>Mi Cuenta</strong>.
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => setTabActiva('mi-cuenta')}>
              Cambiar clave ahora
            </button>
          </div>
        )}

        {mensaje.texto && (
          <div className={`toast-banner ${mensaje.tipo}`}>
            <span>{mensaje.texto}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setMensaje({ texto: '', tipo: '' })}>✕</button>
          </div>
        )}

        {/* RESUMEN SUPERIOR KPI */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Insumos en Catálogo</div>
            <div className="kpi-value">{productos.length}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Stock Crítico / Mínimo</div>
            <div className="kpi-value" style={{ color: stockBajoCount > 0 ? 'var(--danger)' : 'var(--success)' }}>
              {stockBajoCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Menús Pendientes Hoy</div>
            <div className="kpi-value" style={{ color: 'var(--primary)' }}>{menusPendientesCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Alertas de Faltantes</div>
            <div className="kpi-value" style={{ color: reportes.length > 0 ? 'var(--warning)' : 'var(--success)' }}>
              {reportes.length}
            </div>
          </div>
        </div>

        {/* =========================================================
            PESTAÑA 1: INVENTARIO FIFO (INDUSTRIALES Y NATURALES)
        ========================================================= */}
        {tabActiva === 'inventario' && (
          <div className={esAdminOSup ? 'grid-2' : ''}>
            {esAdminOSup && (
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">➕ Ingreso de Mercadería y Lote FIFO</h2>
                </div>
                <form onSubmit={handleGuardarProductoFIFO}>
                  <div className="form-group">
                    <label>Tipo de Insumo</label>
                    <select
                      value={prodForm.categoria}
                      onChange={(e) =>
                        setProdForm({
                          ...prodForm,
                          categoria: e.target.value,
                          es_natural_sin_vencimiento: e.target.value === 'NATURAL',
                        })
                      }
                    >
                      <option value="INDUSTRIAL">🏭 Industrial / Envasado (con lote y vencimiento)</option>
                      <option value="NATURAL">🥬 Natural / Fresco (frutas, verduras, carnes frescas)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Nombre del Producto</label>
                    <input
                      required
                      placeholder="Ej. Pechuga de pollo, Arroz blanco, Zanahoria..."
                      value={prodForm.nombre_producto}
                      onChange={(e) => setProdForm({ ...prodForm, nombre_producto: e.target.value })}
                    />
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Cantidad Ingresada</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Ej. 10"
                        value={prodForm.cantidad_ingresada}
                        onChange={(e) => setProdForm({ ...prodForm, cantidad_ingresada: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Unidad Base</label>
                      <select
                        value={prodForm.unidad_base}
                        onChange={(e) => setProdForm({ ...prodForm, unidad_base: e.target.value })}
                      >
                        <option value="kg">Kilogramos (kg)</option>
                        <option value="g">Gramos (g)</option>
                        <option value="L">Litros (L)</option>
                        <option value="ml">Mililitros (ml)</option>
                        <option value="unidad">Unidades</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>
                        N° de Lote {prodForm.categoria === 'NATURAL' ? '(Opcional: autogenera)' : '(Obligatorio)'}
                      </label>
                      <input
                        required={prodForm.categoria === 'INDUSTRIAL'}
                        placeholder={prodForm.categoria === 'NATURAL' ? 'Auto: NAT-FECHA' : 'Ej. LOTE-A402'}
                        value={prodForm.numero_lote}
                        onChange={(e) => setProdForm({ ...prodForm, numero_lote: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        Fecha Vencimiento {prodForm.categoria === 'NATURAL' ? '(Opcional si es fresco)' : '(Obligatorio)'}
                      </label>
                      <input
                        type="date"
                        required={prodForm.categoria === 'INDUSTRIAL'}
                        value={prodForm.fecha_vencimiento}
                        onChange={(e) => setProdForm({ ...prodForm, fecha_vencimiento: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Stock Mínimo Alerta</label>
                      <input
                        type="number"
                        step="0.01"
                        value={prodForm.stock_minimo}
                        onChange={(e) => setProdForm({ ...prodForm, stock_minimo: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Proveedor / Origen</label>
                      <input
                        placeholder="Ej. Distribuidora Norte / Verdulería"
                        value={prodForm.proveedor_origen}
                        onChange={(e) => setProdForm({ ...prodForm, proveedor_origen: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Observación</label>
                    <input
                      placeholder="Remito, factura o estado de recepción"
                      value={prodForm.observacion}
                      onChange={(e) => setProdForm({ ...prodForm, observacion: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Registrar Ingreso y Lote FIFO
                  </button>
                </form>
              </div>
            )}

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📋 Stock Actual y Cola FIFO de Lotes</h2>
              </div>

              <div className="search-bar">
                <input
                  className="search-input"
                  placeholder="🔍 Buscar producto, descripción o número de lote..."
                  value={buscarProducto}
                  onChange={(e) => setBuscarProducto(e.target.value)}
                />
                <select
                  style={{ width: 'auto' }}
                  value={filtroCatProducto}
                  onChange={(e) => setFiltroCatProducto(e.target.value)}
                >
                  <option value="TODAS">Todos los tipos</option>
                  <option value="INDUSTRIAL">🏭 Industriales</option>
                  <option value="NATURAL">🥬 Naturales / Frescos</option>
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Tipo</th>
                      <th>Stock Total</th>
                      <th>Orden de Salida FIFO (Lotes activos)</th>
                      {esAdminOSup && <th>Acción</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {productosFiltrados.map((p) => {
                      const bajo = Number(p.stock_actual) <= Number(p.stock_minimo);
                      return (
                        <tr key={p.id_producto}>
                          <td>
                            <strong>{p.nombre_producto}</strong>
                            {p.descripcion && (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.descripcion}</div>
                            )}
                          </td>
                          <td>
                            <span className={`badge ${p.categoria === 'NATURAL' ? 'badge-green' : 'badge-blue'}`}>
                              {p.categoria === 'NATURAL' ? '🥬 Natural' : '🏭 Industrial'}
                            </span>
                          </td>
                          <td>
                            <strong style={{ color: bajo ? 'var(--danger)' : 'var(--text-main)' }}>
                              {p.stock_actual} {p.unidad_base}
                            </strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Mín: {p.stock_minimo} {p.unidad_base}
                            </div>
                          </td>
                          <td>
                            {p.lotes && p.lotes.length > 0 ? (
                              p.lotes.map((l, idx) => (
                                <div key={l.id_lote} className="lote-pill">
                                  {idx === 0 && <strong>1° Sale → </strong>}
                                  <strong>{l.numero_lote}</strong>: {l.cantidad_actual} {p.unidad_base}{' '}
                                  {l.fecha_vencimiento ? `(Vto: ${l.fecha_vencimiento})` : '(Fresco s/vto)'}
                                </div>
                              ))
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Sin lotes activos</span>
                            )}
                          </td>
                          {esAdminOSup && (
                            <td>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleEliminarProducto(p.id_producto, p.nombre_producto)}
                              >
                                Eliminar
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {productosFiltrados.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          No se encontraron productos con ese criterio.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 2: NUTRICIÓN — ARMADO DE MENÚS Y RECETAS CLÍNICAS
        ========================================================= */}
        {tabActiva === 'nutricion' && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🥗 Prescribir Menú y Receta al Paciente</h2>
              </div>
              <form onSubmit={handleCrearMenuReceta}>
                <div className="form-group">
                  <label>Paciente Internado</label>
                  <select
                    required
                    value={menuForm.id_paciente}
                    onChange={(e) => setMenuForm({ ...menuForm, id_paciente: e.target.value })}
                  >
                    <option value="">-- Seleccionar paciente --</option>
                    {pacientes
                      .filter((p) => p.activo)
                      .map((p) => (
                        <option key={p.id_paciente} value={p.id_paciente}>
                          Hab. {p.habitacion} Cama {p.cama} — {p.nombre} {p.apellido} ({p.patologia})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Fecha</label>
                    <input
                      type="date"
                      required
                      value={menuForm.fecha_menu}
                      onChange={(e) => setMenuForm({ ...menuForm, fecha_menu: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Turno de Comida</label>
                    <select
                      value={menuForm.turno_comida}
                      onChange={(e) => setMenuForm({ ...menuForm, turno_comida: e.target.value })}
                    >
                      <option value="DESAYUNO">Desayuno</option>
                      <option value="ALMUERZO">Almuerzo</option>
                      <option value="MERIENDA">Merienda</option>
                      <option value="CENA">Cena</option>
                      <option value="COLACION">Colación</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Nombre del Menú Clínico</label>
                  <input
                    required
                    placeholder="Ej. Pollo hervido con arroz, verduras y sopa liviana"
                    value={menuForm.nombre_menu}
                    onChange={(e) => setMenuForm({ ...menuForm, nombre_menu: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Indicaciones Dietéticas (sin sal, procesado, etc.)</label>
                  <textarea
                    rows={2}
                    placeholder="Detalles clínicos para cocina..."
                    value={menuForm.descripcion_dieta}
                    onChange={(e) => setMenuForm({ ...menuForm, descripcion_dieta: e.target.value })}
                  />
                </div>

                {/* CONSTRUCTOR DE INGREDIENTES CON CONVERSIÓN AUTOMÁTICA */}
                <div style={{ background: 'var(--bg-soft)', padding: '0.9rem', borderRadius: '12px', marginBottom: '1rem', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.6rem' }}>
                    🧾 Ingredientes de la Receta (conversión automática g/kg y ml/L)
                  </div>

                  <div className="form-group">
                    <select
                      value={ingredienteTemp.id_producto}
                      onChange={(e) => setIngredienteTemp({ ...ingredienteTemp, id_producto: e.target.value })}
                    >
                      <option value="">-- Elegir ingrediente del stock --</option>
                      {productos.map((p) => (
                        <option key={p.id_producto} value={p.id_producto}>
                          {p.nombre_producto} (Disp: {p.stock_actual} {p.unidad_base})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Cant. (ej. 200)"
                      value={ingredienteTemp.cantidad_ingrediente}
                      onChange={(e) => setIngredienteTemp({ ...ingredienteTemp, cantidad_ingrediente: e.target.value })}
                    />
                    <select
                      value={ingredienteTemp.unidad_medida}
                      onChange={(e) => setIngredienteTemp({ ...ingredienteTemp, unidad_medida: e.target.value })}
                    >
                      <option value="g">Gramos (g)</option>
                      <option value="kg">Kilogramos (kg)</option>
                      <option value="ml">Mililitros (ml)</option>
                      <option value="L">Litros (L)</option>
                      <option value="unidad">Unidades</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem' }}>
                    <input
                      placeholder="Nota cocción (ej. hervido, en sopa)"
                      value={ingredienteTemp.preparacion_nota}
                      onChange={(e) => setIngredienteTemp({ ...ingredienteTemp, preparacion_nota: e.target.value })}
                    />
                    <button type="button" className="btn btn-ghost" onClick={agregarIngredienteAReceta}>
                      + Agregar
                    </button>
                  </div>

                  {ingredientesReceta.length > 0 && (
                    <div style={{ marginTop: '0.8rem' }}>
                      {ingredientesReceta.map((ing, i) => (
                        <div key={i} className="ingrediente-chip">
                          <span>
                            <strong>{ing.nombre_producto}</strong>: {ing.cantidad_ingrediente} {ing.unidad_medida}
                            {ing.preparacion_nota ? ` (${ing.preparacion_nota})` : ''}
                          </span>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setIngredientesReceta((prev) => prev.filter((_, idx) => idx !== i))}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Enviar Receta a Cocina
                </button>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📑 Menús Prescriptos y Estado de Despacho</h2>
              </div>

              {menus.map((m) => (
                <div key={m.id_menu} className="menu-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.5rem' }}>
                    <div>
                      <span className="badge badge-blue">{m.turno_comida}</span>{' '}
                      <span className={`badge ${m.estado === 'DESPACHADO' ? 'badge-green' : 'badge-amber'}`}>
                        {m.estado === 'DESPACHADO'
                          ? `✓ Despachado ${m.hora_despacho ? new Date(m.hora_despacho).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs' : ''}`
                          : '⏳ Pendiente en Cocina'}
                      </span>
                      <h3 style={{ fontSize: '1rem', marginTop: '0.4rem' }}>{m.nombre_menu}</h3>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Paciente: <strong>{m.paciente ? `${m.paciente.nombre} ${m.paciente.apellido} (Hab. ${m.paciente.habitacion} Cama ${m.paciente.cama})` : 'General'}</strong> — Fecha: {m.fecha_menu}
                      </div>
                    </div>

                    {m.estado === 'PENDIENTE' && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleEliminarMenu(m.id_menu)}>
                        Cancelar
                      </button>
                    )}
                  </div>

                  {m.descripcion_dieta && (
                    <p style={{ fontSize: '0.84rem', marginTop: '0.4rem', color: '#334155' }}>
                      Indicaciones: {m.descripcion_dieta}
                    </p>
                  )}

                  <div style={{ marginTop: '0.65rem' }}>
                    {(m.ingredientes || []).map((ing) => (
                      <div key={ing.id_menu_ingrediente} className="ingrediente-chip">
                        <span>
                          • {ing.producto?.nombre_producto}: <strong>{ing.cantidad_ingrediente} {ing.unidad_medida}</strong>
                          {ing.preparacion_nota ? ` — ${ing.preparacion_nota}` : ''}
                        </span>
                        <span className={`badge ${ing.alcanza ? 'badge-green' : 'badge-red'}`}>
                          {ing.alcanza ? 'Stock OK' : `Falta (hay ${ing.stock_actual_producto} ${ing.unidad_base_producto})`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 3: COCINA — RECETAS RECIBIDAS, DESPACHO Y MERMAS
        ========================================================= */}
        {tabActiva === 'cocina' && (
          <div className="grid-2">
            <div>
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">📤 Salida Manual / Merma (Descuento FIFO)</h2>
                </div>
                <form onSubmit={handleRegistrarConsumoManual}>
                  <div className="form-group">
                    <label>Producto</label>
                    <select
                      required
                      value={consumoForm.id_producto}
                      onChange={(e) => {
                        const prod = productos.find((p) => p.id_producto === Number(e.target.value));
                        setConsumoForm({
                          ...consumoForm,
                          id_producto: e.target.value,
                          unidad_consumo: prod ? prod.unidad_base : 'kg',
                        });
                      }}
                    >
                      <option value="">-- Seleccionar producto --</option>
                      {productos.map((p) => (
                        <option key={p.id_producto} value={p.id_producto}>
                          {p.nombre_producto} (Disp: {p.stock_actual} {p.unidad_base})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Cantidad</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={consumoForm.cantidad_consumida}
                        onChange={(e) => setConsumoForm({ ...consumoForm, cantidad_consumida: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Unidad</label>
                      <select
                        value={consumoForm.unidad_consumo}
                        onChange={(e) => setConsumoForm({ ...consumoForm, unidad_consumo: e.target.value })}
                      >
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="L">L</option>
                        <option value="ml">ml</option>
                        <option value="unidad">unidad</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Motivo</label>
                    <select
                      value={consumoForm.motivo}
                      onChange={(e) => setConsumoForm({ ...consumoForm, motivo: e.target.value })}
                    >
                      <option value="Preparación en cocina">Preparación general en cocina</option>
                      <option value="MERMA / DESCARTE - Vencimiento">Merma / Descarte por vencimiento</option>
                      <option value="MERMA / DESCARTE - Mal estado">Merma / Descarte por mal estado</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Descontar Stock por FIFO
                  </button>
                </form>
              </div>

              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">🚨 Enviar Alerta Manual de Faltante</h2>
                </div>
                <form onSubmit={handleCrearReporteManual}>
                  <div className="form-group">
                    <label>Producto Faltante</label>
                    <input
                      required
                      placeholder="Ej. Pechuga de pollo"
                      value={reporteForm.producto_solicitado}
                      onChange={(e) => setReporteForm({ ...reporteForm, producto_solicitado: e.target.value })}
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Cantidad Necesaria</label>
                      <input
                        required
                        placeholder="Ej. 5 kg"
                        value={reporteForm.cantidad_necesaria}
                        onChange={(e) => setReporteForm({ ...reporteForm, cantidad_necesaria: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Urgencia</label>
                      <select
                        value={reporteForm.urgencia}
                        onChange={(e) => setReporteForm({ ...reporteForm, urgencia: e.target.value })}
                      >
                        <option value="ALTA">Alta (Inmediata)</option>
                        <option value="MEDIA">Media</option>
                        <option value="BAJA">Baja</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-warning" style={{ width: '100%' }}>
                    Enviar Alerta a Supervisor / Admin
                  </button>
                </form>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🍽️ Recetas Recibidas de Nutrición</h2>
                <select
                  style={{ width: 'auto' }}
                  value={filtroEstadoMenu}
                  onChange={(e) => setFiltroEstadoMenu(e.target.value)}
                >
                  <option value="TODOS">Todos</option>
                  <option value="PENDIENTE">⏳ Pendientes</option>
                  <option value="DESPACHADO">✓ Despachados</option>
                </select>
              </div>

              {menusFiltrados.map((m) => (
                <div key={m.id_menu} className="menu-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <span className="badge badge-blue">{m.turno_comida}</span>{' '}
                      <span className={`badge ${m.estado === 'DESPACHADO' ? 'badge-green' : 'badge-amber'}`}>
                        {m.estado}
                      </span>
                      <h3 style={{ fontSize: '1.05rem', marginTop: '0.35rem' }}>{m.nombre_menu}</h3>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        Paciente: <strong>{m.paciente ? `${m.paciente.nombre} ${m.paciente.apellido}` : 'General'}</strong> | Hab. {m.paciente?.habitacion} Cama {m.paciente?.cama} | Patología: <strong>{m.paciente?.patologia}</strong>
                      </div>
                    </div>

                    {m.estado === 'DESPACHADO' && m.hora_despacho && (
                      <div className="badge badge-green">
                        🕒 Despachado: {new Date(m.hora_despacho).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs
                      </div>
                    )}
                  </div>

                  {m.descripcion_dieta && (
                    <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--primary-soft)', borderRadius: '8px', fontSize: '0.85rem' }}>
                      <strong>Indicaciones de Nutrición:</strong> {m.descripcion_dieta}
                    </div>
                  )}

                  <div style={{ marginTop: '0.75rem' }}>
                    {(m.ingredientes || []).map((ing) => (
                      <div key={ing.id_menu_ingrediente} className="ingrediente-chip">
                        <span>
                          <strong>{ing.producto?.nombre_producto}</strong>: {ing.cantidad_ingrediente} {ing.unidad_medida}
                          {ing.preparacion_nota ? ` (${ing.preparacion_nota})` : ''}
                        </span>
                        <span className={`badge ${ing.alcanza ? 'badge-green' : 'badge-red'}`}>
                          {ing.alcanza
                            ? `✓ Hay ${ing.stock_actual_producto} ${ing.unidad_base_producto}`
                            : `✕ Falta (hay ${ing.stock_actual_producto} ${ing.unidad_base_producto})`}
                        </span>
                      </div>
                    ))}
                  </div>

                  {m.estado === 'PENDIENTE' && (
                    <div style={{ marginTop: '0.85rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                      {m.listo_para_despachar ? (
                        <button className="btn btn-success" onClick={() => handleDespacharMenu(m.id_menu)}>
                          ✓ Confirmar Preparación y Despachar Menú
                        </button>
                      ) : (
                        <>
                          <div style={{ width: '100%', fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>
                            No se puede despachar porque faltan ingredientes en el inventario.
                          </div>
                          <button className="btn btn-warning" onClick={() => handleAlertarFaltanteMenu(m.id_menu)}>
                            🚨 Alertar Faltante al Supervisor y Administrador
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 4: PACIENTES, ACOMPAÑANTES E HISTORIAL MÉDICO
        ========================================================= */}
        {tabActiva === 'pacientes' && (
          <div className={esAdminOSup ? 'grid-2' : ''}>
            {esAdminOSup && (
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    {pacienteEditandoId ? '✏️ Editar Ficha y Acompañante' : '🏥 Ingreso de Paciente y Acompañante'}
                  </h2>
                </div>
                <form onSubmit={handleGuardarPaciente}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Nombre Paciente</label>
                      <input required value={pacienteForm.nombre} onChange={(e) => setPacienteForm({ ...pacienteForm, nombre: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Apellido Paciente</label>
                      <input required value={pacienteForm.apellido} onChange={(e) => setPacienteForm({ ...pacienteForm, apellido: e.target.value })} />
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>DNI Paciente</label>
                      <input required value={pacienteForm.dni} onChange={(e) => setPacienteForm({ ...pacienteForm, dni: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Celular Paciente</label>
                      <input value={pacienteForm.celular} onChange={(e) => setPacienteForm({ ...pacienteForm, celular: e.target.value })} />
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Habitación</label>
                      <input required value={pacienteForm.habitacion} onChange={(e) => setPacienteForm({ ...pacienteForm, habitacion: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Cama</label>
                      <input required value={pacienteForm.cama} onChange={(e) => setPacienteForm({ ...pacienteForm, cama: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Patología / Dieta</label>
                      <select value={pacienteForm.patologia} onChange={(e) => setPacienteForm({ ...pacienteForm, patologia: e.target.value })}>
                        <option value="General">General</option>
                        <option value="Diabetes">Diabetes</option>
                        <option value="Celíaca">Celíaca</option>
                        <option value="Hiposódica">Hiposódica</option>
                        <option value="Blanda / Gástrica">Blanda / Gástrica</option>
                        <option value="Post-Operatorio">Post-Operatorio</option>
                        <option value="Renal">Renal</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-soft)', padding: '0.85rem', borderRadius: '12px', marginBottom: '0.85rem', border: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      🤝 Datos del Acompañante (quedan registrados en el historial médico)
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Nombre y Apellido Acompañante</label>
                        <input value={pacienteForm.acompanante} onChange={(e) => setPacienteForm({ ...pacienteForm, acompanante: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>DNI Acompañante</label>
                        <input value={pacienteForm.acompanante_dni} onChange={(e) => setPacienteForm({ ...pacienteForm, acompanante_dni: e.target.value })} />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Celular Acompañante</label>
                        <input value={pacienteForm.acompanante_celular} onChange={(e) => setPacienteForm({ ...pacienteForm, acompanante_celular: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label>Parentesco / Vínculo</label>
                        <input placeholder="Ej. Madre, Esposo/a, Hijo/a" value={pacienteForm.acompanante_parentesco} onChange={(e) => setPacienteForm({ ...pacienteForm, acompanante_parentesco: e.target.value })} />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Observaciones Médicas</label>
                    <textarea rows={2} value={pacienteForm.observaciones} onChange={(e) => setPacienteForm({ ...pacienteForm, observaciones: e.target.value })} />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      {pacienteEditandoId ? 'Guardar Cambios' : 'Registrar Ingreso'}
                    </button>
                    {pacienteEditandoId && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setPacienteEditandoId(null);
                          setPacienteForm({
                            nombre: '', apellido: '', dni: '', celular: '', patologia: 'General', observaciones: '',
                            habitacion: '', cama: '', acompanante: '', acompanante_dni: '', acompanante_celular: '', acompanante_parentesco: '',
                          });
                        }}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">📋 Censo Clínico e Historial de Pacientes</h2>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    style={{ width: 'auto' }}
                    checked={verPacientesAlta}
                    onChange={(e) => setVerPacientesAlta(e.target.checked)}
                  />
                  Ver dados de alta
                </label>
              </div>

              <div className="search-bar">
                <input
                  className="search-input"
                  placeholder="🔍 Buscar paciente, DNI, habitación, patología o acompañante..."
                  value={buscarPaciente}
                  onChange={(e) => setBuscarPaciente(e.target.value)}
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Hab / Cama</th>
                      <th>Paciente</th>
                      <th>Patología</th>
                      <th>Acompañante</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pacientesFiltrados.map((p) => (
                      <tr key={p.id_paciente}>
                        <td>
                          <strong>Hab. {p.habitacion}</strong>
                          <div>Cama {p.cama}</div>
                          <span className={`badge ${p.activo ? 'badge-green' : 'badge-amber'}`}>
                            {p.activo ? 'Internado' : 'Alta médica'}
                          </span>
                        </td>
                        <td>
                          <strong>{p.nombre} {p.apellido}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            DNI: {p.dni} {p.celular ? `| Tel: ${p.celular}` : ''}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-purple">{p.patologia}</span>
                          {p.observaciones && (
                            <div style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>{p.observaciones}</div>
                          )}
                        </td>
                        <td>
                          {p.acompanante ? (
                            <div style={{ fontSize: '0.82rem' }}>
                              <strong>{p.acompanante}</strong> ({p.acompanante_parentesco || 'Familiar'})
                              <div style={{ color: 'var(--text-muted)' }}>
                                DNI: {p.acompanante_dni || 'S/D'} | Tel: {p.acompanante_celular || 'S/D'}
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Sin acompañante</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => verHistorialMedico(p.id_paciente)}>
                              📄 Historia Médica
                            </button>
                            {esAdminOSup && p.activo && (
                              <>
                                <button className="btn btn-primary btn-sm" onClick={() => cargarPacienteParaEditar(p)}>
                                  ✏️ Editar
                                </button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleDarAltaPaciente(p)}>
                                  Alta Médica
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 5: COMPRAS, ALERTAS Y AUDITORÍA CATEGORIZADA
        ========================================================= */}
        {tabActiva === 'reportes-auditoria' && esAdminOSup && (
          <div>
            {/* ALERTAS DE FALTANTES */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🚨 Alertas de Faltantes Pendientes ({reportes.length})</h2>
              </div>
              {reportes.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No hay alertas pendientes de cocina.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Producto Solicitado</th>
                        <th>Cantidad</th>
                        <th>Urgencia</th>
                        <th>Detalle</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportes.map((r) => (
                        <tr key={r.id_reporte}>
                          <td><strong>{r.producto_solicitado}</strong></td>
                          <td>{r.cantidad_necesaria}</td>
                          <td><span className="badge badge-red">{r.urgencia}</span></td>
                          <td>{r.observacion}</td>
                          <td>
                            <button className="btn btn-success btn-sm" onClick={() => handleResolverReporte(r.id_reporte)}>
                              ✓ Marcar Resuelto
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* AUDITORÍA CATEGORIZADA */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🛡️ Auditoría del Sistema por Categoría</h2>
                <select
                  style={{ width: 'auto' }}
                  value={filtroCatAuditoria}
                  onChange={(e) => setFiltroCatAuditoria(e.target.value)}
                >
                  <option value="TODAS">Todas las categorías</option>
                  <option value="USUARIOS_SEGURIDAD">🔐 Usuarios, Perfiles y Contraseñas</option>
                  <option value="PACIENTES_CLINICA">🏥 Pacientes, Acompañantes y Altas</option>
                  <option value="INVENTARIO_FIFO">📦 Inventario, Lotes FIFO y Mermas</option>
                  <option value="COCINA_MENUS">🍽️ Prescripción y Despacho de Menús</option>
                  <option value="REPORTES">🚨 Alertas de Faltantes</option>
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha y Hora</th>
                      <th>Categoría</th>
                      <th>Usuario / Rol</th>
                      <th>Acción</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditorias.map((a) => (
                      <tr key={a.id_auditoria}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                          {new Date(a.fecha_evento).toLocaleString('es-AR')}
                        </td>
                        <td>
                          <span className="badge badge-purple">{a.categoria}</span>
                        </td>
                        <td>
                          <strong>{a.nombre_usuario}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {a.rol_usuario}
                          </div>
                        </td>
                        <td><span className="badge badge-blue">{a.accion}</span></td>
                        <td>{a.detalle}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RESUMEN MENSUAL DE COMPRAS Y CONSUMOS */}
            <div className="grid-2">
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>📥 Resumen Mensual de Compras</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Mes</th>
                      <th>Ingresos</th>
                      <th>Total Unidades</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(comprasData.resumenMensual || []).map((rm) => (
                      <tr key={rm.mes}>
                        <td><strong>{rm.mes}</strong></td>
                        <td>{rm.cantidad_operaciones}</td>
                        <td>{rm.total_unidades}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card">
                <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>📤 Resumen Diario de Cocina vs. Mermas</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Cocina</th>
                      <th>Mermas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(consumosData.resumenDiario || []).map((rd) => (
                      <tr key={rd.fecha}>
                        <td><strong>{rd.fecha}</strong></td>
                        <td>{rd.total_cocina}</td>
                        <td style={{ color: rd.total_merma > 0 ? 'var(--danger)' : 'inherit' }}>{rd.total_merma}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 6: ADMINISTRACIÓN DE PERSONAL Y ROLES (SOLO ADMIN)
        ========================================================= */}
        {tabActiva === 'usuarios' && esAdmin && (
          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  {usuarioEditandoId ? '✏️ Editar Personal' : '👤 Registrar Nuevo Personal'}
                </h2>
              </div>
              <form onSubmit={handleGuardarUsuarioAdmin}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Nombre</label>
                    <input required value={nuevoUsuarioForm.name} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Apellido</label>
                    <input required value={nuevoUsuarioForm.surname} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, surname: e.target.value })} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>DNI</label>
                    <input value={nuevoUsuarioForm.dni} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, dni: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Celular</label>
                    <input value={nuevoUsuarioForm.celular} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, celular: e.target.value })} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Email Institucional</label>
                    <input type="email" required value={nuevoUsuarioForm.email} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Rol en el Hospital</label>
                    <select value={nuevoUsuarioForm.rol} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, rol: e.target.value })}>
                      <option value="cocinero">Cocinero</option>
                      <option value="nutricionista">Nutricionista</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="administrador">Administrador</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Matrícula (opcional)</label>
                    <input value={nuevoUsuarioForm.matricula} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, matricula: e.target.value })} />
                  </div>
                  {!usuarioEditandoId && (
                    <div className="form-group">
                      <label>Contraseña Inicial</label>
                      <input type="password" required value={nuevoUsuarioForm.password} onChange={(e) => setNuevoUsuarioForm({ ...nuevoUsuarioForm, password: e.target.value })} />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    {usuarioEditandoId ? 'Guardar Cambios' : 'Crear Cuenta'}
                  </button>
                  {usuarioEditandoId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setUsuarioEditandoId(null);
                        setNuevoUsuarioForm({ name: '', surname: '', dni: '', celular: '', matricula: '', email: '', password: '', rol: 'cocinero' });
                      }}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">👥 Cuentas del Hospital</h2>
              </div>
              <div className="search-bar">
                <input
                  className="search-input"
                  placeholder="🔍 Buscar por nombre, DNI, email o rol..."
                  value={buscarUsuario}
                  onChange={(e) => setBuscarUsuario(e.target.value)}
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Personal</th>
                      <th>DNI / Celular</th>
                      <th>Rol</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuariosFiltrados.map((u) => (
                      <tr key={u.id_usuario}>
                        <td>
                          <strong>{u.name} {u.surname}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </td>
                        <td>
                          <div>DNI: {u.dni || 'S/D'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Tel: {u.celular || 'S/D'}</div>
                        </td>
                        <td><span className="badge badge-blue">{u.rol}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setUsuarioEditandoId(u.id_usuario);
                                setNuevoUsuarioForm({
                                  name: u.name,
                                  surname: u.surname,
                                  dni: u.dni || '',
                                  celular: u.celular || '',
                                  matricula: u.matricula || '',
                                  email: u.email,
                                  password: '',
                                  rol: u.rol,
                                });
                              }}
                            >
                              ✏️ Editar
                            </button>
                            <button
                              className="btn btn-warning btn-sm"
                              onClick={() => setResetPassModal({ abierto: true, user: u, password_temporal: '' })}
                            >
                              🔑 Clave Temp.
                            </button>
                            {u.rol !== 'administrador' && u.id_usuario !== usuarioActual.id_usuario && (
                              <button className="btn btn-danger btn-sm" onClick={() => handleEliminarUsuarioAdmin(u)}>
                                Eliminar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            PESTAÑA 7: MI CUENTA (ESTILO PERFIL DE RED SOCIAL)
        ========================================================= */}
        {tabActiva === 'mi-cuenta' && (
          <div className="grid-2">
            <div className="card">
              <div className="profile-cover" style={{ background: perfilForm.avatar_color }} />
              <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div className="profile-avatar-lg" style={{ background: perfilForm.avatar_color }}>
                  {(perfilForm.name?.[0] || 'U') + (perfilForm.surname?.[0] || '')}
                </div>
                <span className="badge badge-blue" style={{ textTransform: 'uppercase' }}>{usuarioActual.rol}</span>
              </div>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                {perfilForm.name} {perfilForm.surname}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                {usuarioActual.email} • Todos los cambios quedan registrados en auditoría.
              </p>

              <form onSubmit={handleActualizarMiPerfil}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Nombre</label>
                    <input required value={perfilForm.name} onChange={(e) => setPerfilForm({ ...perfilForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Apellido</label>
                    <input required value={perfilForm.surname} onChange={(e) => setPerfilForm({ ...perfilForm, surname: e.target.value })} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>DNI</label>
                    <input value={perfilForm.dni} onChange={(e) => setPerfilForm({ ...perfilForm, dni: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Celular</label>
                    <input value={perfilForm.celular} onChange={(e) => setPerfilForm({ ...perfilForm, celular: e.target.value })} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Matrícula Profesional</label>
                    <input value={perfilForm.matricula} onChange={(e) => setPerfilForm({ ...perfilForm, matricula: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Color de Perfil</label>
                    <input type="color" value={perfilForm.avatar_color} onChange={(e) => setPerfilForm({ ...perfilForm, avatar_color: e.target.value })} style={{ height: '40px' }} />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Guardar Datos de Perfil
                </button>
              </form>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">🔐 Seguridad y Cambio de Contraseña</h2>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Si olvidaste tu clave y el Administrador te asignó una contraseña temporal, ingresala abajo como "Contraseña actual" y definí tu nueva clave personal.
              </p>

              <form onSubmit={handleCambiarMiPassword}>
                <div className="form-group">
                  <label>Contraseña Actual (o Temporal)</label>
                  <input
                    type="password"
                    required
                    value={passForm.password_actual}
                    onChange={(e) => setPassForm({ ...passForm, password_actual: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Nueva Contraseña Personal</label>
                  <input
                    type="password"
                    required
                    value={passForm.password_nueva}
                    onChange={(e) => setPassForm({ ...passForm, password_nueva: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Confirmar Nueva Contraseña</label>
                  <input
                    type="password"
                    required
                    value={passForm.password_confirmar}
                    onChange={(e) => setPassForm({ ...passForm, password_confirmar: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
                  Actualizar Mi Contraseña
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* MODAL HISTORIA MÉDICA DE PACIENTE Y ACOMPAÑANTE */}
      {historialPacienteModal && (
        <div className="modal-backdrop" onClick={() => setHistorialPacienteModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 className="card-title">
                📄 Historia Médica — {historialPacienteModal.nombre} {historialPacienteModal.apellido}
              </h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setHistorialPacienteModal(null)}>✕</button>
            </div>

            <div style={{ background: 'var(--bg-soft)', padding: '0.85rem', borderRadius: '12px', marginBottom: '1rem', fontSize: '0.86rem' }}>
              <div><strong>DNI:</strong> {historialPacienteModal.dni} | <strong>Patología:</strong> {historialPacienteModal.patologia}</div>
              <div><strong>Ubicación:</strong> Habitación {historialPacienteModal.habitacion}, Cama {historialPacienteModal.cama}</div>
              <div>
                <strong>Acompañante:</strong> {historialPacienteModal.acompanante || 'No registrado'}{' '}
                {historialPacienteModal.acompanante_dni ? `(DNI ${historialPacienteModal.acompanante_dni}, Tel: ${historialPacienteModal.acompanante_celular || 'S/D'})` : ''}
              </div>
            </div>
          ))
        )}
      </div>
<CentroAyuda rolActual ={usuario.rol} abierto ={ayudaAbierta} onCerrar= {() => setAyudaAbierta(false)} /> 

            <h3 style={{ fontSize: '0.95rem', marginBottom: '0.6rem' }}>Cronología de Eventos, Acompañantes y Dietas</h3>
            {(historialPacienteModal.historial_pacientes || []).map((h) => (
              <div key={h.id_historial} style={{ padding: '0.65rem', borderLeft: '3px solid var(--primary)', background: '#f8fafc', marginBottom: '0.5rem', borderRadius: '0 8px 8px 0', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <span className="badge badge-blue">{h.tipo_evento}</span>
                  <span>{new Date(h.fecha_registro).toLocaleString('es-AR')}</span>
                </div>
                <div style={{ marginTop: '0.3rem' }}>{h.descripcion}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL CONTRASEÑA TEMPORAL ADMIN */}
      {resetPassModal.abierto && (
        <div className="modal-backdrop" onClick={() => setResetPassModal({ abierto: false, user: null, password_temporal: '' })}>
          <div className="modal-box" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h2 className="card-title" style={{ marginBottom: '0.5rem' }}>
              🔑 Asignar Contraseña Temporal
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Usuario: <strong>{resetPassModal.user?.name} {resetPassModal.user?.surname}</strong>. Al iniciar sesión con esta clave, el sistema le pedirá que defina una nueva.
            </p>
            <form onSubmit={handleResetearPasswordAdmin}>
              <div className="form-group">
                <label>Contraseña Temporal</label>
                <input
                  required
                  placeholder="Ej. Temp2026"
                  value={resetPassModal.password_temporal}
                  onChange={(e) => setResetPassModal({ ...resetPassModal, password_temporal: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Asignar Clave</button>
                <button type="button" className="btn btn-ghost" onClick={() => setResetPassModal({ abierto: false, user: null, password_temporal: '' })}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CENTRO DE AYUDA F1 */}
      {mostrarAyudaF1 && (
        <div className="modal-backdrop" onClick={() => setMostrarAyudaF1(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 className="card-title">❓ Centro de Ayuda Rápida (Rol: {usuarioActual.rol.toUpperCase()})</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setMostrarAyudaF1(false)}>Cerrar (Esc)</button>
            </div>
            <input
              className="search-input"
              style={{ marginBottom: '1rem' }}
              placeholder="🔍 Buscar duda (FIFO, recetas, despacho, clave temporal, modo offline)..."
              value={busquedaAyuda}
              onChange={(e) => setBusquedaAyuda(e.target.value)}
            />
            {[
              {
                q: '¿Cómo funciona el sistema FIFO en productos industriales y naturales?',
                a: 'Al ingresar mercadería industrial se registra lote y vencimiento; en productos naturales (frutas/verduras) el lote se autogenera y el vencimiento es opcional. Al cocinar o despachar un menú, el sistema descuenta primero el lote más próximo a vencer o el más antiguo.',
              },
              {
                q: '¿Cómo arma un menú el Nutricionista y cómo lo despacha Cocina?',
                a: 'El Nutricionista selecciona al paciente, turno e ingredientes en gramos/mililitros/unidades. El Cocinero recibe la receta, ve si alcanza el stock (con conversión automática g↔kg y ml↔L) y presiona "Confirmar y Despachar Menú" (registrando hora exacta) o "Alertar Faltante".',
              },
              {
                q: '¿Qué pasa si se corta internet?',
                a: 'El backend detecta la falta de conexión con Supabase y conmuta automáticamente a PostgreSQL Local, mostrándolo en la insignia superior.',
              },
              {
                q: '¿Cómo edito mi perfil o recupero una contraseña olvidada?',
                a: 'Cualquier usuario puede entrar a "Mi Cuenta" (arriba a la derecha) para editar su nombre, DNI, celular o contraseña. Si olvida su clave, el Administrador le asigna una clave temporal desde "Personal & Roles".',
              },
            ]
              .filter(
                (item) =>
                  item.q.toLowerCase().includes(busquedaAyuda.toLowerCase()) ||
                  item.a.toLowerCase().includes(busquedaAyuda.toLowerCase())
              )
              .map((item, idx) => (
                <div key={idx} style={{ padding: '0.75rem', background: 'var(--bg-soft)', borderRadius: '10px', marginBottom: '0.6rem' }}>
                  <strong>{item.q}</strong>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{item.a}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );6
}

export default App;