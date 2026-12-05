import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { leerPreferencias, aplicarPreferencias } from './constants/accesibilidad';
import { useSGC } from './SGCContext';

// Layout
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import BackgroundAnimation from './components/layout/BackgroundAnimation';

// Cada módulo se descarga aparte (lazy); al iniciar sesión se precargan en segundo plano para que abrirlos sea inmediato.
const PRECARGAS = [];
const precargable = (cargar) => { PRECARGAS.push(cargar); return cargar; };

// Módulos PRIORITARIOS
import DashboardView from './components/dashboard/DashboardView';
const AccionCorrectivaViewExternal = lazy(precargable(() => import('./components/AccionCorrectivaView')));
const PlanMejoraViewExternal = lazy(precargable(() => import('./components/PlanMejoraView')));
const IndicadoresView = lazy(precargable(() => import('./components/indicadores')));
const GestorAprobacionesView = lazy(precargable(() => import('./components/aprobaciones')));
const SettingsView = lazy(precargable(() => import('./components/settings')));
const BuzonView = lazy(precargable(() => import('./components/buzon/BuzonView')));

// Módulos secundarios (para escalar)
const RiesgosView = lazy(precargable(() => import('./components/riesgos')));
const DocumentosView = lazy(precargable(() => import('./components/documentos')));
const AuditoriasView = lazy(precargable(() => import('./components/auditorias')));
const BitacoraView = lazy(precargable(() => import('./components/bitacora')));
const AgenteISOView = lazy(precargable(() => import('./components/iso/AgenteISOView')));
const ManualCalidadView = lazy(precargable(() => import('./components/manual/ManualCalidadView')));
const RevisionDireccionView = lazy(precargable(() => import('./components/revision/RevisionDireccionView')));
import ModalInactividad from './components/common/ModalInactividad';
import LoginView from './components/common/LoginView';
import BannerObligacionesCaptura from './components/common/BannerObligacionesCaptura';
import ErrorBoundary from './components/common/ErrorBoundary';
import MobileBottomNav from './components/layout/MobileBottomNav';
import MobileExecutiveBar from './components/layout/MobileExecutiveBar';
const MobilePortalView = lazy(precargable(() => import('./components/mobile/MobilePortalView')));
import { useIsMobile } from './hooks';


function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // Con poco ancho (pantalla chica o zoom) el menú se compacta solo para dejar espacio al contenido.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1280);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1279px)');
    const alCambiar = (e) => setSidebarCollapsed(e.matches);
    mq.addEventListener('change', alCambiar);
    return () => mq.removeEventListener('change', alCambiar);
  }, []);
  const [activeTabEstado, setActiveTabEstado] = useState(() => (new URLSearchParams(window.location.search).has('auditoria') ? 'audits' : 'dashboard'));
  const [navNonce, setNavNonce] = useState(0);
  const activeTab = activeTabEstado;
  // Cada clic en el menú remonta el módulo: si estabas dentro de una ficha, vuelves a su lista.
  const setActiveTab = useCallback((id) => { setNavNonce((n) => n + 1); setActiveTabEstado(id); }, []);
  const [areaFiltroMobile, setAreaFiltroMobile] = useState('');
  const { isMobile } = useIsMobile();
  const [forzarModoEscritorio, setForzarModoEscritorio] = useState(() => {
    try {
      return sessionStorage.getItem('sgc_forzar_desktop') === 'true';
    } catch {
      return false;
    }
  });

  const cambiarModoEscritorio = (val) => {
    setForzarModoEscritorio(val);
    try {
      sessionStorage.setItem('sgc_forzar_desktop', val ? 'true' : 'false');
    } catch {
      // ignore
    }
  };

  const {
    isLoaded,
    accionesCorrectivas,
    setAccionesCorrectivas,
    planesMejora,
    setPlanesMejora,
    indicadoresData,
    setIndicadoresData,
    usuarios,
    setUsuarios,
    riesgos,
    setRiesgos,
    documentos,
    setDocumentos,
    auditorias,
    setAuditorias,
    evidencias,
    setEvidencias,
    usuarioLogueado,
    puedeTodasAreas,
    areaUsuario,
    usuarioActivoId,
    setUsuarioActivoId,
    sesionActiva,
    estadoSync
  } = useSGC();

  // Accesibilidad de cada usuario (tamaño de letra, tablas marcadas), guardada en este navegador.
  useEffect(() => { aplicarPreferencias(leerPreferencias(usuarioLogueado?.email)); }, [usuarioLogueado?.email]);
  useEffect(() => {
    if (!usuarioLogueado) return undefined;
    const enReposo = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const id = enReposo(() => PRECARGAS.forEach((cargar) => cargar().catch(() => {}))); // si falla, se carga al abrir el módulo
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [usuarioLogueado]);

  // Si la sesión no está activa (por logout o inactividad de 1 hora), mostrar pantalla de login
  if (!sesionActiva || !usuarioLogueado || usuarioLogueado.debe_cambiar_password) {
    return <LoginView />;
  }
  // Con sesión vigente, esperar el estado del organismo (segundos) antes de mostrar módulos:
  // así una computadora nueva ve lo mismo que las demás desde el primer render.
  if (!estadoSync?.cargado && !estadoSync?.ultimoError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        <div className="flex items-center gap-3"><span className="w-4 h-4 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" /> Cargando información del organismo…</div>
      </div>
    );
  }

  // Si estamos en un dispositivo móvil (< 768px) y no se ha forzado el modo de escritorio,
  // mostrar la vista ejecutiva móvil exclusiva (Opción 1: consulta, pendientes y procedimientos).
  if (isMobile && !forzarModoEscritorio) {
    return (
      <div className="bg-slate-50 min-h-screen font-sans text-slate-800">
        <ModalInactividad />
        <ErrorBoundary>
          <Suspense fallback={<div className="p-8 text-sm text-slate-600" role="status">Cargando módulo…</div>}>
            <MobilePortalView onCambiarAModoEscritorio={() => cambiarModoEscritorio(true)} />
          </Suspense>
        </ErrorBoundary>
      </div>
    );
  }

  // === RENDER MÓDULO ACTIVO ===
  const renderModule = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            accionesCorrectivas={accionesCorrectivas}
            planesMejora={planesMejora}
            documentos={documentos}
            auditorias={auditorias}
            setActiveTab={setActiveTab}
          />
        );
      case 'ac':
        return (
          <AccionCorrectivaViewExternal
            accionesCorrectivas={accionesCorrectivas}
            setAccionesCorrectivas={setAccionesCorrectivas}
            evidencias={evidencias}
            setEvidencias={setEvidencias}
            usuarios={usuarios}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
            usuarioLogueado={usuarioLogueado}
          />
        );
      case 'pm':
        return (
          <PlanMejoraViewExternal
            planesMejora={planesMejora}
            setPlanesMejora={setPlanesMejora}
            usuarios={usuarios}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
            usuarioLogueado={usuarioLogueado}
          />
        );
      case 'indicadores':
        return (
          <IndicadoresView
            indicadoresData={indicadoresData}
            setIndicadoresData={setIndicadoresData}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
          />
        );
      case 'revision_direccion':
        return (
          <RevisionDireccionView
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
          />
        );
      case 'riesgos':
        return (
          <RiesgosView
            riesgos={riesgos}
            setRiesgos={setRiesgos}
            usuarios={usuarios}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
            setActiveTab={setActiveTab}
          />
        );
      case 'gestor':
        return (
          <GestorAprobacionesView
            accionesCorrectivas={accionesCorrectivas}
            planesMejora={planesMejora}
            setAccionesCorrectivas={setAccionesCorrectivas}
            setPlanesMejora={setPlanesMejora}
            usuarios={usuarios}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
            usuarioLogueado={usuarioLogueado}
            setActiveTab={setActiveTab}
          />
        );
      case 'documents':
        return (
          <DocumentosView
            documentos={documentos}
            setDocumentos={setDocumentos}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
          />
        );
      case 'audits':
        return (
          <AuditoriasView
            auditorias={auditorias}
            setAuditorias={setAuditorias}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
          />
        );
      case 'agente_iso':
        return <AgenteISOView setActiveTab={setActiveTab} />;
      case 'manual':
        return <ManualCalidadView />;
      case 'buzon':
        return ['Super Admin', 'Admin'].includes(usuarioLogueado?.rol) ? <BuzonView /> : null;
      case 'bitacora':
        return (
          <DocumentosView
            documentos={documentos}
            setDocumentos={setDocumentos}
            puedeTodasAreas={puedeTodasAreas}
            areaUsuario={areaUsuario}
          />
        );
      case 'settings':
        return (
          <SettingsView
            usuarios={usuarios}
            setUsuarios={setUsuarios}
          />
        );
      default:
        return null;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Panel Principal' },
    { id: 'ac', label: 'Acciones Correctivas' },
    { id: 'pm', label: 'Planes de Mejora' },
    { id: 'revision_direccion', label: 'Revisión por la Dirección (OOMRSC-04)' },
    { id: 'indicadores', label: 'Indicadores' },
    { id: 'riesgos', label: 'Matriz de Riesgos y Oportunidades' },
    { id: 'gestor', label: 'Aprobaciones' },
    { id: 'documents', label: 'Control Documental' },
    { id: 'audits', label: 'Auditorías' },
    { id: 'agente_iso', label: 'Asesor Normativo ISO' },
    { id: 'settings', label: 'Configuración' },
    { id: 'buzon', label: 'Buzón SGC' },
  ];
  const activeItem = navItems.find(item => item.id === activeTab);

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800 overflow-hidden">
      <ModalInactividad />
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        usuarioLogueado={usuarioLogueado}
      />

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-[#001f42]/40 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden bg-slate-50">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
          setIsSidebarOpen={setIsSidebarOpen}
          setActiveTab={setActiveTab}
          usuarios={usuarios}
          usuarioLogueado={usuarioLogueado}
          setUsuarioActivoId={setUsuarioActivoId}
          modulos={navItems.filter((m) => m.id !== 'buzon' || ['Super Admin', 'Admin'].includes(usuarioLogueado?.rol))}
        />

        <main className={`flex-1 overflow-x-hidden overflow-y-auto p-3 pb-24 sm:p-5 sm:pb-6 lg:p-6 lg:pb-6 transition-opacity duration-700 ease-out ${isLoaded ? 'opacity-100' : 'opacity-0'} relative`}>
          <div className="relative z-10 w-full">
            <div className="w-full space-y-4">
              {/* Barra Ejecutiva de Consulta Móvil (Sólo visible en pantallas móviles) */}
              <MobileExecutiveBar
                areaFiltroMobile={areaFiltroMobile}
                setAreaFiltroMobile={setAreaFiltroMobile}
              />

              {/* Banner de Obligaciones de Captura SGC (Sólo en escritorio donde se captura) */}
              <div className="hidden md:block">
                <BannerObligacionesCaptura setActiveTab={setActiveTab} />
              </div>

              <ErrorBoundary key={`${activeTab}-${navNonce}`}>
                <Suspense fallback={<div className="p-8 text-sm text-slate-600" role="status">Cargando módulo…</div>}>{renderModule()}</Suspense>
              </ErrorBoundary>
            </div>
          </div>
        </main>
      </div>

      {/* Navegación ergonómica inferior en móviles */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      {/* Botón flotante para regresar a Vista Móvil Ejecutiva si se forzó la versión de escritorio */}
      {isMobile && forzarModoEscritorio && (
        <button
          onClick={() => cambiarModoEscritorio(false)}
          className="fixed bottom-20 right-4 z-50 bg-[#001f42] hover:bg-sky-900 text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-2xl border border-sky-400/60 flex items-center gap-1.5 transition-transform active:scale-95 animate-fade-in-up"
          title="Regresar a Vista Móvil Ejecutiva"
        >
          <span>📱</span>
          <span>Volver a Vista Móvil</span>
        </button>
      )}
    </div>
  );
}

export default App;