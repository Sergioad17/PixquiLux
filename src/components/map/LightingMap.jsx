import { useEffect, useMemo, useState } from 'react';
import {
  Lamp,
  CheckCircle2,
  AlertTriangle,
  Cctv,
  Bell,
  ShieldAlert,
  Leaf,
  PlayCircle,
  Wrench,
  Route,
  Flame,
  Eraser,
  Eye,
  EyeOff
} from 'lucide-react';
import LeafletMapView from './LeafletMapView';
import MapLegend from './MapLegend';
import MapFilters from './MapFilters';
import PoleDetailPanel from './PoleDetailPanel';
import EventSimulationModal from './EventSimulationModal';
import MaintenanceReportModal from './MaintenanceReportModal';
import RouteCalculatorModal from './RouteCalculatorModal';
import SafeRoutePanel from '../routes/SafeRoutePanel';
import { api } from '../../services/api';
import { diagnosticsApi } from '../../services/diagnosticsApi';

const statusLabel = {
  active: 'Activo',
  low_light: 'Baja iluminación',
  failure: 'Falla',
  alert: 'Alerta',
  offline: 'Sin conexión'
};

function LightingMap() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [poles, setPoles] = useState([]);
  const [zones, setZones] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [routes, setRoutes] = useState({ recommendation: { path: [] } });
  const [selectedPole, setSelectedPole] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [highlightPoleId, setHighlightPoleId] = useState('');
  const [showEventModal, setShowEventModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [safeRouteNodes, setSafeRouteNodes] = useState([]);
  const [routeSelectActive, setRouteSelectActive] = useState(false);
  const [routeEndpoints, setRouteEndpoints] = useState(null);
  const [mapPick, setMapPick] = useState(null);
  const [mapImpact, setMapImpact] = useState({ critical_zones: [], active_poles: [] });

  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    zone: 'all',
    layers: {
      poles: true,
      monitored: true,
      alerts: true,
      heatMap: false,
      unmonitored: true,
      routes: false
    }
  });

  const loadMapData = async () => {
    try {
      setLoading(true);
      const data = await api.getMapa();
      let impact = { critical_zones: [], active_poles: [] };
      try {
        impact = await diagnosticsApi.mapImpact(1);
      } catch (_error) {
        impact = { critical_zones: [], active_poles: [] };
      }
      setPoles(data.poles);
      setZones(data.zones);
      setAlerts(data.alerts);
      setRoutes(data.routes || { recommendation: { path: [] } });
      setMapImpact(impact || { critical_zones: [], active_poles: [] });
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMapData();
  }, []);

  const now = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

  const filteredPoles = useMemo(() => {
    return poles.filter((pole) => {
      if (filters.status !== 'all' && pole.status !== filters.status) return false;
      if (filters.type !== 'all' && pole.type !== filters.type) return false;
      if (filters.zone !== 'all' && pole.zoneName !== filters.zone) return false;
      return true;
    });
  }, [poles, filters]);

  const summary = useMemo(() => {
    const totalVisible = filteredPoles.length;
    const active = filteredPoles.filter((p) => p.status === 'active').length;
    const failure = filteredPoles.filter((p) => p.status === 'failure' || p.status === 'alert').length;
    const smart = filteredPoles.filter((p) => p.type === 'smart').length;
    const activeAlerts = alerts.filter((a) => a.status === 'Abierta' || a.status === 'En revisión').length;
    const unmonitored = zones.filter((z) => !z.monitored).length;
    const saving = filteredPoles.filter((p) => p.lightIntensity <= 40 && p.status === 'active').length;
    const criticalZones = (mapImpact.critical_zones || []).length;

    let mapStatus = { label: 'Operativo', tone: 'ok' };
    if (activeAlerts > 0 && failure > 0) mapStatus = { label: 'Alerta activa', tone: 'critical' };
    else if (failure > 0) mapStatus = { label: 'Atención requerida', tone: 'warn' };

    return { totalVisible, active, failure, smart, activeAlerts, unmonitored, saving, criticalZones, mapStatus };
  }, [filteredPoles, alerts, zones, mapImpact]);

  const handleFilterChange = (key, value) => {
    if (key === 'layer') {
      setFilters((prev) => ({ ...prev, layers: { ...prev.layers, [value]: !prev.layers[value] } }));
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handlePanelAction = async (action, pole) => {
    const map = {
      simulate_failure: { type: 'Poste apagado', risk: 'Alto' },
      simulate_low_light: { type: 'Baja iluminación', risk: 'Medio' },
      simulate_help_button: { type: 'Botón de ayuda presionado', risk: 'Crítico' },
      simulate_movement: { type: 'Movimiento detectado', risk: 'Medio' },
      simulate_camera_obstructed: { type: 'Cámara obstruida', risk: 'Alto' },
      simulate_abrupt_movement: { type: 'Movimiento brusco', risk: 'Crítico' }
    };

    if (map[action]) {
      await api.simulateEvent({ poleId: pole.id, ...map[action], description: '' });
      await loadMapData();
      return;
    }

    if (action === 'set_maintenance') {
      await api.createMaintenance({ poleId: pole.id, zone: pole.zoneName, fault: 'Inspección manual requerida', priority: 'Alta', status: 'Pendiente', description: '' });
      await loadMapData();
      return;
    }

    if (action === 'mark_attended') {
      const latest = alerts.find((item) =>
        item.poleId === pole.id &&
        ['Abierta', 'En revisión'].includes(item.status)
      );
      if (latest) {
        await api.updateAlertStatus(latest.id, 'Resuelta');
        await loadMapData();
      }
    }
  };


  const handleEventSimulationSubmit = async (payload) => {
    await api.simulateEvent(payload);
    setShowEventModal(false);
    await loadMapData();
  };

  const handleMaintenanceSubmit = async (payload) => {
    await api.createMaintenance(payload);
    setShowMaintenanceModal(false);
    await loadMapData();
  };

  const calculateRoute = async (payload) => {
    const result = await api.calculateRoute(payload);
    setRoutes((prev) => ({ ...prev, recommendation: result.recommendation }));
    setShowRouteModal(false);
  };

  const clearSimulation = async () => {
    await loadMapData();
    setHighlightPoleId('');
    setSelectedPole(null);
    setSelectedZone(null);
  };

  const selectedPoleState = selectedPole ? poles.find((p) => p.id === selectedPole.id) || selectedPole : null;

  if (loading) return <section className="dashboard-card"><p>Cargando mapa...</p></section>;
  if (error) {
    return (
      <section className="dashboard-card">
        <p>Error al cargar Mapa: {error}</p>
        <button type="button" className="map-action-chip" onClick={loadMapData}>Reintentar</button>
      </section>
    );
  }

  return (
    <section className="map-page">
      <header className="dashboard-hero map-hero">
        <div className="hero-text">
          <span className={`hero-eyebrow eyebrow-${summary.mapStatus.tone}`}>
            <span className="live-dot" />
            {summary.mapStatus.label} · Mapa de alumbrado
          </span>
          <h2 className="hero-title">Mapa interactivo del sistema</h2>
          <p className="hero-subtitle">Visualización geográfica de postes, zonas monitoreadas, alertas activas y rutas seguras.</p>
        </div>

        <div className="hero-meta">
          <div className="hero-meta-item"><p className="hero-meta-label">Postes visibles</p><p className="hero-meta-value hero-meta-strong">{summary.totalVisible}</p></div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item"><p className="hero-meta-label">Alertas activas</p><p className="hero-meta-value"><span className={`hero-pill hero-pill-${summary.activeAlerts > 0 ? 'critical' : 'ok'}`}>{summary.activeAlerts}</span></p></div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item"><p className="hero-meta-label">Última lectura</p><p className="hero-meta-value">{now}</p></div>
        </div>
      </header>

      <section className="kpi-grid map-kpi-grid">
        <MiniKpi tone="base" icon={<Lamp size={16} />} title="Postes visibles" value={summary.totalVisible} />
        <MiniKpi tone="ok" icon={<CheckCircle2 size={16} />} title="Activos" value={summary.active} />
        <MiniKpi tone="critical" icon={<AlertTriangle size={16} />} title="Con falla" value={summary.failure} />
        <MiniKpi tone="base" icon={<Cctv size={16} />} title="Inteligentes" value={summary.smart} />
        <MiniKpi tone="warn" icon={<Bell size={16} />} title="Alertas activas" value={summary.activeAlerts} />
        <MiniKpi tone="critical" icon={<ShieldAlert size={16} />} title="Sin monitoreo" value={summary.unmonitored} />
        <MiniKpi tone="critical" icon={<AlertTriangle size={16} />} title="Zonas críticas" value={summary.criticalZones} />
        <MiniKpi tone="energy" icon={<Leaf size={16} />} title="Modo ahorro" value={summary.saving} />
      </section>

      <div className="map-toolbar">
        <button type="button" className="map-toolbar-toggle" onClick={() => setFiltersOpen((v) => !v)}>
          {filtersOpen ? <EyeOff size={14} /> : <Eye size={14} />}
          {filtersOpen ? 'Ocultar filtros' : 'Mostrar filtros'}
        </button>
        <div className="map-toolbar-actions">
          <button type="button" className="map-action-chip" onClick={() => setShowEventModal(true)}><PlayCircle size={14} /> Simular evento</button>
          <button type="button" className="map-action-chip" onClick={() => setShowRouteModal(true)}><Route size={14} /> Calcular ruta</button>
          <button type="button" className="map-action-chip" onClick={() => setShowMaintenanceModal(true)}><Wrench size={14} /> Mantenimiento</button>
          <button type="button" className={`map-action-chip ${filters.layers.heatMap ? 'map-action-chip-active' : ''}`} onClick={() => setFilters((p) => ({ ...p, layers: { ...p.layers, heatMap: !p.layers.heatMap } }))}><Flame size={14} /> Mapa de calor</button>
          <button type="button" className="map-action-chip map-action-chip-ghost" onClick={clearSimulation}><Eraser size={14} /> Recargar datos</button>
        </div>
      </div>

      {filtersOpen && <MapFilters filters={filters} zones={zones} onChange={handleFilterChange} />}

      {filters.layers.routes && (
        <SafeRoutePanel
          onPathChange={setSafeRouteNodes}
          onSelectActiveChange={setRouteSelectActive}
          onEndpointsChange={setRouteEndpoints}
          mapPick={mapPick}
        />
      )}

      <section className="map-layout-stack">
        <div className="dashboard-card map-canvas-wrap map-leaflet-wrap">
          <LeafletMapView
            poles={filters.layers.poles ? filteredPoles : []}
            zones={zones}
            safeRouteNodes={filters.layers.routes ? safeRouteNodes : null}
            routeSelectActive={filters.layers.routes && routeSelectActive}
            routeEndpoints={filters.layers.routes ? routeEndpoints : null}
            onMapPick={(latlng) => setMapPick({ ...latlng, ts: Date.now() })}
            showHeatMap={filters.layers.heatMap}
            showMonitored={filters.layers.monitored}
            showUnmonitored={filters.layers.unmonitored}
            selectedPole={selectedPoleState}
            highlightPoleId={highlightPoleId}
            onSelectPole={(p) => { setSelectedPole(p); setHighlightPoleId(''); }}
            onSelectZone={setSelectedZone}
          />

          {selectedZone && !selectedZone.monitored ? (
            <div className="zone-warning-panel">
              <div className="zone-warning-head">
                <ShieldAlert size={16} />
                <strong>{selectedZone.name}</strong>
                <button type="button" className="zone-warning-close" onClick={() => setSelectedZone(null)}>×</button>
              </div>
              <p>Zona fuera de cobertura del sistema. No cuenta con postes activos suficientes.</p>
              <p className="muted-cell">Se recomienda evitar durante trayectos nocturnos.</p>
            </div>
          ) : null}
        </div>

        <MapLegend />
      </section>

      <PoleDetailPanel pole={selectedPoleState} onClose={() => setSelectedPole(null)} onAction={handlePanelAction} />

      <EventSimulationModal open={showEventModal} poles={poles} onClose={() => setShowEventModal(false)} onSubmit={handleEventSimulationSubmit} />
      <MaintenanceReportModal open={showMaintenanceModal} poles={poles} onClose={() => setShowMaintenanceModal(false)} onSubmit={handleMaintenanceSubmit} />
      <RouteCalculatorModal open={showRouteModal} zones={zones} onClose={() => setShowRouteModal(false)} onSubmit={calculateRoute} />
    </section>
  );
}

function MiniKpi({ tone, icon, title, value }) {
  return (
    <article className={`kpi-card kpi-card-pro tone-${tone} kpi-card-compact`}>
      <div className="kpi-card-head"><span className={`kpi-icon kpi-icon-${tone}`}>{icon}</span></div>
      <p className="kpi-title">{title}</p>
      <h3 className="kpi-value">{value}</h3>
    </article>
  );
}

export default LightingMap;
