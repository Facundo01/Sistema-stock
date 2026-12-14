import { useState, useEffect } from 'react';

const AYUDAS = [
  // COCINERO
  { rol: 'cocinero', categoria: 'Cocina', pregunta: '¿Cómo descuento un producto que usé en cocina?', pasos: ['1. Andá a "Módulo de Cocina"', '2. Elegí el producto del inventario', '3. Poné la cantidad y la unidad (Kg, Gr, Lt, Unidad)', '4. Elegí "Preparación de Menú Diario" o "MERMA" si estaba dañado', '5. Tocá "Procesar Operación"'] },
  { rol: 'cocinero', categoria: 'Cocina', pregunta: '¿Cómo reporto que falta un insumo?', pasos: ['1. Andá a "Solicitar Insumos"', '2. Escribí el producto que falta, ej: Pollo', '3. Poné la cantidad aproximada', '4. Si es para hoy, poné "¡Urgente para hoy!"', '5. Tocá "Enviar Reporte al Administrador"'] },
  { rol: 'cocinero', categoria: 'Pacientes', pregunta: '¿Cómo veo qué dieta tiene cada paciente?', pasos: ['1. Mirá arriba el "Censo de Pacientes"', '2. Tocá la tarjeta de la patología para filtrar', '3. Abajo en "Menús Planificados del Día" ves la dieta de cada uno'] },
  // NUTRICIONISTA
  { rol: 'nutricionista', categoria: 'Nutrición', pregunta: '¿Cómo asigno una dieta a un paciente?', pasos: ['1. Andá a "Módulo de Nutrición"', '2. Elegí el paciente (fijate habitación, cama y patología)', '3. Elegí el protocolo de dieta', '4. Escribí el detalle del almuerzo / cena', '5. Tocá "Asignar Dieta del Día"'] },
  { rol: 'nutricionista', categoria: 'Nutrición', pregunta: '¿Cómo cambio o elimino una dieta?', pasos: ['1. Bajá a "Menús Planificados del Día"', '2. Buscá el paciente', '3. Tocá "Actualizar / Eliminar Dieta"', '4. Volvé a cargar la dieta correcta'] },
  // ADMINISTRADOR
  { rol: 'administrador', categoria: 'Pacientes', pregunta: '¿Cómo ingreso un paciente nuevo?', pasos: ['1. Andá a "Registrar Ingreso de Paciente"', '2. Cargá nombre, apellido y DNI', '3. Elegí la patología en el selector', '4. Cargá habitación, cama y acompañante', '5. Tocá "Registrar Ingreso"'] },
  { rol: 'administrador', categoria: 'Stock', pregunta: '¿Cómo cargo stock o un producto nuevo?', pasos: ['1. Andá a "Administrar Productos"', '2. Si ya existe, poné el mismo nombre y se suma solo', '3. Si es nuevo, elegí unidad base y stock mínimo', '4. Tocá "Guardar / Sumar Stock"'] },
  { rol: 'administrador', categoria: 'Personal', pregunta: '¿Cómo creo un usuario o reseteo una clave?', pasos: ['1. Andá a "Gestión de Personal"', '2. Para crear: completá datos, elegí rol y tocá "Crear Personal"', '3. Para clave olvidada: tocá "Resetear Clave" al lado del usuario', '4. Escribí la clave temporal y avisale'] },
  { rol: 'administrador', categoria: 'Reportes', pregunta: '¿Cómo resuelvo un pedido de cocina?', pasos: ['1. Andá a "Pedidos y Reportes de Faltantes"', '2. Los urgentes tienen borde rojo', '3. Cuando lo comprás o entregás, tocá "Marcar Resuelto"'] },
  // TODOS
  { rol: 'todos', categoria: 'General', pregunta: '¿Cómo inicio sesión y cierro sesión?', pasos: ['1. Entrá con tu correo y contraseña', '2. Para salir, tocá "Cerrar Sesión" arriba a la derecha', '3. Si te quedás sin datos, tocá "Actualizar Datos"'] },
];

export default function CentroAyuda({ rolActual, abierto, onCerrar }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('TODAS');

  useEffect(() => {
    const manejarTecla = (e) => {
      if (e.key === 'Escape') onCerrar();
    };
    if (abierto) window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const filtradas = AYUDAS.filter(a => {
    const esMiRol = a.rol === 'todos' || a.rol === rolActual;
    const coincideCat = categoria === 'TODAS' || a.categoria === categoria;
    const coincideBusqueda = a.pregunta.toLowerCase().includes(busqueda.toLowerCase());
    return esMiRol && coincideCat && coincideBusqueda;
  });
  
  const categorias = ['TODAS', ...new Set(AYUDAS.filter(a => a.rol === 'todos' || a.rol === rolActual).map(a => a.categoria))];

  return (
    <div onClick={onCerrar} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 999, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '40px' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '95%', maxWidth: '700px', maxHeight: '85vh', overflowY: 'auto', background: '#1e1e1e', color: '#fff', borderRadius: '12px', border: '1px solid #8b5cf6', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>❓ Centro de Ayuda</h2>
          <button onClick={onCerrar} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Cerrar (ESC)</button>
        </div>
        <p style={{ color: '#aaa' }}>Rol: <strong style={{ color: '#a78bfa' }}>{rolActual}</strong> — Escribí lo que necesitás o elegí una categoría.</p>

        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar ayuda... ej: dieta, stock, clave" autoFocus style={{ width: '100%', padding: '12px', background: '#2a2a2a', color: '#fff', border: '1px solid #444', borderRadius: '6px', boxSizing: 'border-box' }} />

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '15px 0' }}>
          {categorias.map(c => (
            <button key={c} onClick={() => setCategoria(c)} style={{ padding: '6px 12px', borderRadius: '20px', border: 'none', cursor: 'pointer', background: categoria === c ? '#7c3aed' : '#2a2a2a', color: '#fff', fontWeight: 'bold' }}>{c}</button>
          ))}
        </div>
        

               {filtradas.length === 0 ? (
          <p style={{ color: '#888' }}>No hay resultados para esa búsqueda.</p>
        ) : (
          filtradas.map((a, i) => (
            <div key={i} style={{ background: '#2a2a2a', padding: '15px', borderRadius: '8px', marginBottom: '12px', borderLeft: '4px solid #8b5cf6' }}>
              <strong>{a.pregunta}</strong>
              <ol style={{ margin: '10px 0 0', paddingLeft: '18px', color: '#ddd', lineHeight: '1.6' }}>
                {a.pasos.map((p, j) => <li key={j}>{p}</li>)}
              </ol>
            </div>
          ))
        )}
          </div>  
         </div>
    );
    }
    