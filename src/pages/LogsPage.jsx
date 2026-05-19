import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle } from 'lucide-react';
import { logsApi } from '../services/logsApi.js';
import { alertsApi } from '../services/alertsApi.js';
import LogsHeader from '../components/logs/LogsHeader.jsx';
import LogsSummaryCards from '../components/logs/LogsSummaryCards.jsx';
import LogsFilters from '../components/logs/LogsFilters.jsx';
import LogsTable from '../components/logs/LogsTable.jsx';
import LogDetailModal from '../components/logs/LogDetailModal.jsx';
import LogTimeline from '../components/logs/LogTimeline.jsx';
import '../styles/Poles.css';
import '../styles/Alerts.css';
import '../styles/Logs.css';

const DEFAULT_FILTERS = {
  search: '',
  module_name: '',
  source: '',
  severity: '',
  action: '',
  entity_type: '',
  user_id: '',
  pole_id: '',
  zone_id: '',
  date_from: '',
  date_to: '',
  only_critical: false,
  only_auto: false,
  page: 1,
  limit: 50
};

const EMPTY_CATALOGS = { zones: [], poles: [], actions: [] };

/**
 * Construye la clave entidad/ID para la línea de tiempo a partir de un registro.
 * Prioriza la entidad principal aunque el log esté enriquecido con varias.
 */
function pickTimelineTarget(log) {
  if (!log) return null;
  if (log.pole_id) return { entity_type: 'pole', entity_id: log.pole_id, title: log.pole_code };
  if (log.event_id) return { entity_type: 'system_event', entity_id: log.event_id, title: log.event_name };
  if (log.route_session_id) return { entity_type: 'route_session', entity_id: log.route_session_id, title: `Trayecto #${log.route_session_id}` };
  if (log.diagnostic_id) return { entity_type: 'diagnostic', entity_id: log.diagnostic_id, title: log.diagnostic_title };
  if (log.maintenance_report_id) return { entity_type: 'maintenance_report', entity_id: log.maintenance_report_id, title: log.maintenance_title };
  if (log.zone_id) return { entity_type: 'zone', entity_id: log.zone_id, title: log.zone_name };
  if (log.entity_type && log.entity_id) return { entity_type: log.entity_type, entity_id: log.entity_id, title: null };
  return null;
}

function LogsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 50 });
  const [summary, setSummary] = useState({});
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState(new Date().toISOString());

  const [detail, setDetail] = useState(null);
  const [timelineTarget, setTimelineTarget] = useState(null);

  // Sanitizar filtros antes de enviarlos al backend (no enviar __reset__ ni page/limit cuando ya están en query).
  const apiFilters = useMemo(() => {
    const out = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (k === '__reset__') return;
      if (v === '' || v === false || v === null || v === undefined) return;
      out[k] = v;
    });
    return out;
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, sum] = await Promise.all([
        logsApi.getLogs(apiFilters),
        logsApi.getLogsSummary(apiFilters)
      ]);
      setRows(list?.rows || []);
      setPagination(list?.pagination || { page: 1, pages: 1, total: 0, limit: 50 });
      setSummary(sum || {});
      setLastUpdate(new Date().toISOString());

      // Alimentar el catálogo dinámico de acciones a partir de los resultados.
      setCatalogs((prev) => {
        const newActions = Array.from(new Set([
          ...(prev.actions || []),
          ...((list?.rows || []).map((r) => r.action).filter(Boolean))
        ])).sort();
        return { ...prev, actions: newActions };
      });
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los registros.');
    } finally {
      setLoading(false);
    }
  }, [apiFilters]);

  const loadCatalogs = useCallback(async () => {
    try {
      const c = await alertsApi.getCatalogs();
      setCatalogs((prev) => ({
        ...prev,
        zones: c?.zones || [],
        poles: c?.poles || []
      }));
    } catch (_) { /* el módulo sigue funcionando sin catálogos */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCatalogs(); }, [loadCatalogs]);

  const onFilter = (key, value) => {
    if (key === '__reset__') {
      setFilters({ ...DEFAULT_FILTERS });
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }));
  };

  const openDetail = async (row) => {
    try {
      const data = await logsApi.getLogById(row.system_audit_log_id);
      setDetail(data);
    } catch (e) {
      setError(e.message || 'No se pudo abrir el detalle.');
    }
  };

  const openTimelineFromRow = (row) => {
    const target = pickTimelineTarget(row);
    if (!target) {
      setError('Este registro no tiene un elemento relacionado para la línea de tiempo.');
      return;
    }
    setTimelineTarget(target);
  };

  const openRelated = (row) => {
    const code = String(row.module_name || '').toLowerCase();
    if (row.pole_id) return navigate('/postes', { state: { highlightPoleId: row.pole_id } });
    if (row.event_id) return navigate('/alertas', { state: { highlightEventId: row.event_id } });
    if (row.maintenance_report_id) return navigate('/mantenimiento', { state: { highlightId: row.maintenance_report_id } });
    if (code === 'mapa' || row.zone_id) return navigate('/mapa-alumbrado', { state: { highlightZoneId: row.zone_id } });
    setError('Este registro no tiene un elemento navegable asociado.');
  };

  const navigateFromDetail = (kind, id) => {
    if (kind === 'pole')        return navigate('/postes', { state: { highlightPoleId: id } });
    if (kind === 'alert')       return navigate('/alertas', { state: { highlightEventId: id } });
    if (kind === 'maintenance') return navigate('/mantenimiento', { state: { highlightId: id } });
    if (kind === 'diagnostic')  return navigate('/postes', { state: { highlightDiagnosticId: id } });
    if (kind === 'route')       return navigate('/mapa-alumbrado', { state: { highlightRouteId: id } });
  };

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      await logsApi.exportLogs({ ...apiFilters, format: 'csv' });
    } catch (e) {
      setError(e.message || 'No se pudo exportar.');
    } finally {
      setExporting(false);
    }
  };

  const goPage = (delta) => {
    setFilters((prev) => {
      const next = Math.max(1, Math.min(pagination.pages || 1, (prev.page || 1) + delta));
      return { ...prev, page: next };
    });
  };

  return (
    <section className="poles-page logs-page">
      <LogsHeader
        summary={summary}
        lastUpdate={lastUpdate}
        onExport={handleExport}
        onRefresh={load}
        exporting={exporting}
        refreshing={loading}
      />

      <LogsSummaryCards summary={summary} />

      <LogsFilters filters={filters} onChange={onFilter} catalogs={catalogs} />

      {error && (
        <div className="poles-error-banner">
          <AlertTriangle size={14} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}

      {loading ? (
        <div className="poles-table-wrap poles-empty">
          <Activity size={16} className="spin" /> Cargando bitácora…
        </div>
      ) : (
        <LogsTable
          rows={rows}
          onDetail={openDetail}
          onRelated={openRelated}
          onTimeline={openTimelineFromRow}
        />
      )}

      <div className="logs-pagination">
        <span>
          {pagination.total
            ? `Mostrando ${rows.length} de ${pagination.total} registros · página ${pagination.page} de ${pagination.pages}`
            : 'Sin registros para mostrar.'}
        </span>
        <div className="logs-pagination-actions">
          <button type="button" disabled={(pagination.page || 1) <= 1 || loading} onClick={() => goPage(-1)}>
            ← Anterior
          </button>
          <button type="button" disabled={(pagination.page || 1) >= (pagination.pages || 1) || loading} onClick={() => goPage(1)}>
            Siguiente →
          </button>
        </div>
      </div>

      {detail && (
        <LogDetailModal
          log={detail}
          onClose={() => setDetail(null)}
          onTimeline={(log) => {
            const target = pickTimelineTarget(log);
            if (target) setTimelineTarget(target);
          }}
          onNavigate={navigateFromDetail}
        />
      )}

      {timelineTarget && (
        <LogTimeline
          entityType={timelineTarget.entity_type}
          entityId={timelineTarget.entity_id}
          title={timelineTarget.title}
          onClose={() => setTimelineTarget(null)}
        />
      )}
    </section>
  );
}

export default LogsPage;
