import { useCallback, useEffect, useMemo, useState } from 'react';
import { BellPlus, RefreshCw, AlertTriangle, Activity } from 'lucide-react';
import { alertsApi } from '../services/alertsApi';
import AlertsToolbar from '../components/alerts/AlertsToolbar';
import AlertsSummaryCards from '../components/alerts/AlertsSummaryCards';
import AlertsTable from '../components/alerts/AlertsTable';
import AlertDetailModal from '../components/alerts/AlertDetailModal';
import AlertTraceabilityModal from '../components/alerts/AlertTraceabilityModal';
import AlertActionModal from '../components/alerts/AlertActionModal';
import AlertAssignMaintenanceModal from '../components/alerts/AlertAssignMaintenanceModal';
import AlertSimulateModal from '../components/alerts/AlertSimulateModal';
import '../styles/Poles.css';
import '../styles/Alerts.css';

const DEFAULT_FILTERS = {
  search: '', category: '', severity: '', status: '',
  zone_id: '', only_critical: false, only_open: false
};

const EMPTY_CATALOGS = {
  organizations: [], severities: [], statuses: [], event_types: [],
  zones: [], poles: [], maintenance_report_types: []
};

function AlertsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [detail, setDetail] = useState(null);
  const [audit, setAudit] = useState(null);
  const [auditAlert, setAuditAlert] = useState(null);
  const [actionState, setActionState] = useState(null);
  const [maintenanceState, setMaintenanceState] = useState(null);
  const [simulateOpen, setSimulateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, sum] = await Promise.all([
        alertsApi.getAlerts(filters),
        alertsApi.getAlertsSummary({ ...filters, only_open: false })
      ]);
      setRows(list);
      setSummary(sum || {});
    } catch (e) {
      setError(e.message || 'No se pudieron cargar las alertas.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadCatalogs = useCallback(async () => {
    try {
      const c = await alertsApi.getCatalogs();
      setCatalogs({ ...EMPTY_CATALOGS, ...c });
    } catch (_) { /* no rompe la página */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCatalogs(); }, [loadCatalogs]);

  const now = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

  const systemStatus = useMemo(() => {
    if ((summary.critical ?? 0) > 0) return { tone: 'critical', label: 'Atención requerida' };
    if ((summary.active ?? 0) > 0) return { tone: 'warn', label: 'Operación con alertas' };
    return { tone: 'ok', label: 'Sin alertas activas' };
  }, [summary]);

  const onFilter = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const openDetail = async (row) => {
    try { setDetail(await alertsApi.getAlertById(row.event_id)); }
    catch (e) { setError(e.message || 'No se pudo abrir el detalle.'); }
  };

  const refreshDetailIfOpen = async (eventId) => {
    if (detail?.event_id === eventId) {
      setDetail(await alertsApi.getAlertById(eventId));
    }
  };

  const openAction = (row, status_code) => setActionState({ row, status_code });

  const submitAction = async ({ note, action_taken }) => {
    try {
      await alertsApi.updateAlertStatus(actionState.row.event_id, {
        status_code: actionState.status_code, note, action_taken
      });
      const eventId = actionState.row.event_id;
      setActionState(null);
      await Promise.all([load(), refreshDetailIfOpen(eventId)]);
    } catch (e) {
      throw e;
    }
  };

  const createMaintenance = async (payload) => {
    try {
      await alertsApi.createMaintenanceFromAlert(maintenanceState.event_id, payload);
      const eventId = maintenanceState.event_id;
      setMaintenanceState(null);
      await Promise.all([load(), refreshDetailIfOpen(eventId)]);
    } catch (e) {
      throw e;
    }
  };

  const createLighting = async (target) => {
    if (!detail) return;
    try {
      await alertsApi.createLightingCommandFromAlert(detail.event_id, {
        target_intensity_percent: target,
        reason: `Acción desde alerta #${detail.event_id}`
      });
      await refreshDetailIfOpen(detail.event_id);
    } catch (e) {
      setError(e.message || 'No se pudo enviar el comando de iluminación.');
    }
  };

  const openTrace = async (row) => {
    try {
      const data = await alertsApi.getAlertAudit(row.event_id);
      setAudit(data);
      setAuditAlert(row);
    } catch (e) {
      setError(e.message || 'No se pudo cargar la trazabilidad.');
    }
  };

  const handleSimulate = async (payload) => {
    try {
      await alertsApi.simulateAlert(payload);
      setSimulateOpen(false);
      await load();
    } catch (e) {
      throw e;
    }
  };

  return (
    <section className="poles-page alerts-page">
      <header className="dashboard-hero">
        <div className="hero-text">
          <span className={`hero-eyebrow eyebrow-${systemStatus.tone}`}>
            <span className="live-dot" />
            {systemStatus.label} · Centro de alertas
          </span>
          <h2 className="hero-title">Alertas del sistema</h2>
          <p className="hero-subtitle">
            Seguimiento de eventos críticos, fallas de alumbrado y seguridad preventiva.
          </p>
        </div>

        <div className="hero-meta">
          <div className="hero-meta-item">
            <p className="hero-meta-label">Última actualización</p>
            <p className="hero-meta-value">{now}</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Activas</p>
            <p className="hero-meta-value hero-meta-strong">{summary.active ?? 0}</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Críticas</p>
            <p className="hero-meta-value">
              <span className={`hero-pill hero-pill-${(summary.critical ?? 0) > 0 ? 'critical' : 'ok'}`}>
                {summary.critical ?? 0}
              </span>
            </p>
          </div>
        </div>
      </header>

      <AlertsSummaryCards summary={summary} />

      <div className="map-toolbar">
        <div className="map-toolbar-actions">
          <button type="button" className="map-action-chip" onClick={() => setSimulateOpen(true)}>
            <BellPlus size={14} /> Simular alerta
          </button>
          <button type="button" className="map-action-chip map-action-chip-ghost" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>
        </div>
        <div className="map-toolbar-actions">
          <span className="poles-toolbar-hint">
            {rows.length} alerta(s) · {summary.in_review ?? 0} en revisión · {summary.resolved_today ?? 0} resuelta(s) hoy
          </span>
        </div>
      </div>

      <AlertsToolbar filters={filters} onChange={onFilter} catalogs={catalogs} />

      {error && (
        <div className="poles-error-banner">
          <AlertTriangle size={14} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}

      {loading ? (
        <div className="poles-table-wrap poles-empty">
          <Activity size={16} className="spin" /> Cargando alertas…
        </div>
      ) : (
        <AlertsTable
          rows={rows}
          onDetail={openDetail}
          onStatus={openAction}
          onMaintenance={setMaintenanceState}
          onTrace={openTrace}
        />
      )}

      {detail && (
        <AlertDetailModal
          alert={detail}
          onClose={() => setDetail(null)}
          onStatus={(status_code) => setActionState({ row: detail, status_code })}
          onLighting={createLighting}
          onMaintenance={() => setMaintenanceState(detail)}
          onTrace={async () => {
            try {
              const data = await alertsApi.getAlertAudit(detail.event_id);
              setAudit(data);
              setAuditAlert(detail);
            } catch (e) {
              setError(e.message || 'No se pudo cargar la trazabilidad.');
            }
          }}
        />
      )}

      {actionState && (
        <AlertActionModal
          item={actionState}
          onClose={() => setActionState(null)}
          onSubmit={submitAction}
        />
      )}

      {maintenanceState && (
        <AlertAssignMaintenanceModal
          alert={maintenanceState}
          catalogs={catalogs}
          onClose={() => setMaintenanceState(null)}
          onSubmit={createMaintenance}
        />
      )}

      {audit && (
        <AlertTraceabilityModal
          audit={audit}
          alert={auditAlert}
          onClose={() => { setAudit(null); setAuditAlert(null); }}
        />
      )}

      {simulateOpen && (
        <AlertSimulateModal
          catalogs={catalogs}
          onClose={() => setSimulateOpen(false)}
          onSubmit={handleSimulate}
        />
      )}
    </section>
  );
}

export default AlertsPage;

