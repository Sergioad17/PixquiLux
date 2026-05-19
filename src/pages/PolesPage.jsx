import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus, RefreshCw, PlayCircle, Wrench, Cctv, Lamp, Wifi, WifiOff,
  AlertTriangle, Battery, ShieldAlert, CheckCircle2, Activity
} from 'lucide-react';
import { polesApi } from '../services/polesApi';
import PolesToolbar from '../components/poles/PolesToolbar';
import PolesTable from '../components/poles/PolesTable';
import PoleFormModal from '../components/poles/PoleFormModal';
import PoleDeleteModal from '../components/poles/PoleDeleteModal';
import PoleTraceabilityModal from '../components/poles/PoleTraceabilityModal';
import PoleDetailPanel from '../components/poles/PoleDetailPanel';
import PoleSimulateModal from '../components/poles/PoleSimulateModal';
import PoleMaintenanceModal from '../components/poles/PoleMaintenanceModal';
import '../styles/Poles.css';

const DEFAULT_FILTERS = {
  search: '', type: '', status: '', zone_id: '', risk: '', include_disabled: false
};

const EMPTY_CATALOGS = {
  pole_models: [], pole_statuses: [], zones: [], organizations: [],
  gateway_poles: [], maintenance_report_types: [], maintenance_statuses: []
};

function PolesPage() {
  const [rows, setRows] = useState([]);
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formState, setFormState] = useState({ open: false, mode: 'create', data: null });
  const [detailPole, setDetailPole] = useState(null);
  const [deletePole, setDeletePole] = useState(null);
  const [tracePole, setTracePole] = useState(null);
  const [simulatePole, setSimulatePole] = useState(null);
  const [maintenancePole, setMaintenancePole] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, c] = await Promise.all([polesApi.getPoles(filters), polesApi.getCatalogs()]);
      setRows(Array.isArray(data) ? data : []);
      setCatalogs({ ...EMPTY_CATALOGS, ...c });
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los postes.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    const count = (fn) => rows.filter(fn).length;
    return {
      total: rows.length,
      basic: count((r) => r.pole_type === 'basic'),
      smart: count((r) => r.pole_type === 'smart'),
      active: count((r) => r.status_code === 'active'),
      failure: count((r) => r.status_code === 'failure'),
      offline: count((r) => r.status_code === 'offline'),
      maintenance: count((r) => r.status_code === 'maintenance'),
      alert: count((r) => (r.risk_score ?? 0) >= 70),
      saving: count((r) => (r.light_intensity_percent ?? 0) > 0 && (r.light_intensity_percent ?? 0) <= 40)
    };
  }, [rows]);

  const now = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

  const systemStatus =
    stats.failure > 0 || stats.alert > 0
      ? { tone: 'critical', label: 'Atención requerida' }
      : stats.offline > 0
      ? { tone: 'warn', label: 'Operación con alertas' }
      : { tone: 'ok', label: 'Operación normal' };

  const uptime = stats.total ? Math.round((stats.active / stats.total) * 1000) / 10 : 0;

  const onFilter = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const openCreate = () => setFormState({
    open: true, mode: 'create',
    data: {
      organization_id: catalogs.organizations[0]?.organization_id ?? null,
      is_simulated: true,
      initial_intensity_percent: 30
    }
  });

  const openEdit = (row) => setFormState({
    open: true, mode: 'edit',
    data: { ...row, coverage_radius_m: row.coverage_radius_m ?? 35 }
  });

  const handleSave = async (payload) => {
    try {
      if (formState.mode === 'create') await polesApi.createPole(payload);
      else await polesApi.updatePole(payload.pole_id, payload);
      setFormState({ open: false, mode: 'create', data: null });
      await load();
    } catch (e) {
      setError(e.message || 'No se pudo guardar.');
    }
  };

  const refreshDetailIfOpen = async (poleId) => {
    if (detailPole?.pole_id === poleId) {
      setDetailPole(await polesApi.getPoleById(poleId));
    }
  };

  const handleView = async (row) => {
    try { setDetailPole(await polesApi.getPoleById(row.pole_id)); }
    catch (e) { setError(e.message || 'No se pudo cargar el detalle.'); }
  };

  const handleSimulateSubmit = async (payload) => {
    try {
      await polesApi.simulatePoleEvent(simulatePole.pole_id, payload);
      const poleId = simulatePole.pole_id;
      setSimulatePole(null);
      await Promise.all([load(), refreshDetailIfOpen(poleId)]);
    } catch (e) {
      setError(e.message || 'No se pudo simular el evento.');
    }
  };

  const handleMaintenanceSubmit = async (payload) => {
    try {
      await polesApi.createPoleMaintenance(maintenancePole.pole_id, payload);
      const poleId = maintenancePole.pole_id;
      setMaintenancePole(null);
      await Promise.all([load(), refreshDetailIfOpen(poleId)]);
    } catch (e) {
      setError(e.message || 'No se pudo crear el reporte de mantenimiento.');
    }
  };

  const handleDeleteConfirm = async (reason) => {
    try {
      await polesApi.deletePole(deletePole.pole_id, reason);
      if (detailPole?.pole_id === deletePole.pole_id) setDetailPole(null);
      setDeletePole(null);
      await load();
    } catch (e) {
      setError(e.message || 'No se pudo dar de baja el poste.');
    }
  };

  const openTrace = async (row) => {
    try { setTracePole(await polesApi.getPoleById(row.pole_id)); }
    catch (e) { setError(e.message || 'No se pudo cargar la trazabilidad.'); }
  };

  // Acciones rápidas del panel de detalle: dispara la simulación, refresca el
  // detalle abierto y sincroniza la fila correspondiente en la tabla principal
  // sin recargar el listado completo (evita parpadeos).
  const handleQuickSimulate = async (pole, simulation_type) => {
    try {
      await polesApi.simulatePoleEvent(pole.pole_id, { simulation_type });
      const fresh = await polesApi.getPoleById(pole.pole_id);

      setDetailPole((prev) => {
        if (prev?.pole_id !== pole.pole_id) return prev;
        return { ...prev, ...fresh };
      });

      // Sincronizar fila en la tabla principal (campos visibles en PolesTable).
      setRows((prev) => prev.map((r) => (
        r.pole_id === pole.pole_id
          ? {
              ...r,
              status_code: fresh.status_code,
              status_name: fresh.status_name,
              pole_status_id: fresh.pole_status_id,
              light_intensity_percent: fresh.light_intensity_percent,
              communication_online: fresh.communication_online,
              motion_detected: fresh.motion_detected,
              thermal_active: fresh.thermal_active,
              night_vision_active: fresh.night_vision_active,
              risk_score: fresh.risk_score,
              risk_label: fresh.risk_label,
              power_watts: fresh.power_watts,
              last_telemetry_at: fresh.last_telemetry_at,
              state_updated_at: fresh.state_updated_at
            }
          : r
      )));
    } catch (e) {
      setError(e.message || 'No se pudo ejecutar la acción.');
      throw e;
    }
  };

  return (
    <section className="poles-page">
      <header className="dashboard-hero">
        <div className="hero-text">
          <span className={`hero-eyebrow eyebrow-${systemStatus.tone}`}>
            <span className="live-dot" />
            {systemStatus.label} · Inventario de postes
          </span>
          <h2 className="hero-title">Postes del sistema PixquiLux</h2>
          <p className="hero-subtitle">
            Gestión de postes de alumbrado público y seguridad preventiva.
          </p>
        </div>

        <div className="hero-meta">
          <div className="hero-meta-item">
            <p className="hero-meta-label">Última actualización</p>
            <p className="hero-meta-value">{now}</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Operatividad</p>
            <p className="hero-meta-value hero-meta-strong">{uptime}%</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Riesgo alto</p>
            <p className="hero-meta-value">
              <span className={`hero-pill hero-pill-${stats.alert > 0 ? 'critical' : 'ok'}`}>
                {stats.alert}
              </span>
            </p>
          </div>
        </div>
      </header>

      <section className="kpi-grid map-kpi-grid">
        <MiniKpi tone="base"     icon={<Lamp size={16} />}           title="Total"            value={stats.total} />
        <MiniKpi tone="base"     icon={<Lamp size={16} />}           title="Básicos"          value={stats.basic} />
        <MiniKpi tone="base"     icon={<Cctv size={16} />}           title="Inteligentes"     value={stats.smart} />
        <MiniKpi tone="ok"       icon={<CheckCircle2 size={16} />}   title="Activos"          value={stats.active} />
        <MiniKpi tone="critical" icon={<AlertTriangle size={16} />}  title="Con falla"        value={stats.failure} />
        <MiniKpi tone="warn"     icon={<WifiOff size={16} />}        title="Sin conexión"     value={stats.offline} />
        <MiniKpi tone="warn"     icon={<Wrench size={16} />}         title="En mantenimiento" value={stats.maintenance} />
        <MiniKpi tone="critical" icon={<ShieldAlert size={16} />}    title="Riesgo alto"      value={stats.alert} />
        <MiniKpi tone="energy"   icon={<Battery size={16} />}        title="Modo ahorro"      value={stats.saving} />
      </section>

      <div className="map-toolbar">
        <div className="map-toolbar-actions">
          <button type="button" className="map-action-chip" onClick={openCreate}>
            <Plus size={14} /> Registrar poste
          </button>
          <button type="button" className="map-action-chip map-action-chip-ghost" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>
        </div>
        <div className="map-toolbar-actions">
          <span className="poles-toolbar-hint">
            {rows.length} poste(s) · {stats.smart} inteligente(s) · {stats.basic} básico(s)
          </span>
        </div>
      </div>

      <PolesToolbar filters={filters} onChange={onFilter} catalogs={catalogs} />

      {error && (
        <div className="poles-error-banner">
          <AlertTriangle size={14} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}

      {loading ? (
        <div className="poles-table-wrap poles-empty">
          <Activity size={16} className="spin" /> Cargando postes…
        </div>
      ) : (
        <PolesTable
          rows={rows}
          onView={handleView}
          onEdit={openEdit}
          onTrace={openTrace}
          onSimulate={setSimulatePole}
          onMaintenance={setMaintenancePole}
          onDelete={setDeletePole}
        />
      )}

      <PoleFormModal
        open={formState.open}
        mode={formState.mode}
        initialData={formState.data}
        catalogs={catalogs}
        onClose={() => setFormState({ open: false, mode: 'create', data: null })}
        onSubmit={handleSave}
      />

      {detailPole && (
        <PoleDetailPanel
          pole={detailPole}
          onClose={() => setDetailPole(null)}
          onSimulate={handleQuickSimulate}
          onCreateMaintenance={(p) => setMaintenancePole(p)}
        />
      )}

      {simulatePole && (
        <PoleSimulateModal
          pole={simulatePole}
          onClose={() => setSimulatePole(null)}
          onSubmit={handleSimulateSubmit}
        />
      )}

      {maintenancePole && (
        <PoleMaintenanceModal
          pole={maintenancePole}
          catalogs={catalogs}
          onClose={() => setMaintenancePole(null)}
          onSubmit={handleMaintenanceSubmit}
        />
      )}

      {deletePole && (
        <PoleDeleteModal
          pole={deletePole}
          onClose={() => setDeletePole(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}

      {tracePole && (
        <PoleTraceabilityModal pole={tracePole} onClose={() => setTracePole(null)} />
      )}
    </section>
  );
}

function MiniKpi({ tone, icon, title, value }) {
  return (
    <article className={`kpi-card kpi-card-pro tone-${tone} kpi-card-compact`}>
      <div className="kpi-card-head">
        <span className={`kpi-icon kpi-icon-${tone}`}>{icon}</span>
      </div>
      <p className="kpi-title">{title}</p>
      <h3 className="kpi-value">{value}</h3>
    </article>
  );
}

export default PolesPage;


