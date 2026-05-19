import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Activity } from 'lucide-react';
import { maintenanceApi } from '../services/maintenanceApi';
import MaintenanceHeader from '../components/maintenance/MaintenanceHeader';
import MaintenanceSummaryCards from '../components/maintenance/MaintenanceSummaryCards';
import MaintenanceFilters from '../components/maintenance/MaintenanceFilters';
import MaintenanceTable from '../components/maintenance/MaintenanceTable';
import MaintenanceFormModal from '../components/maintenance/MaintenanceFormModal';
import MaintenanceDetailModal from '../components/maintenance/MaintenanceDetailModal';
import MaintenanceAssignModal from '../components/maintenance/MaintenanceAssignModal';
import MaintenanceStatusModal from '../components/maintenance/MaintenanceStatusModal';
import MaintenanceCancelModal from '../components/maintenance/MaintenanceCancelModal';
import MaintenanceAuditModal from '../components/maintenance/MaintenanceAuditModal';
import MaintenanceTimeline from '../components/maintenance/MaintenanceTimeline';
import '../styles/Poles.css';
import '../styles/Maintenance.css';

const DEFAULT_FILTERS = {
  search: '', status: '', priority: '', type: '', zone_id: '', pole_id: '',
  assigned_to: '', date_from: '', date_to: '',
  only_critical: false, only_open: false, only_from_alert: false, only_from_diagnostic: false
};

const EMPTY_CATALOGS = { organizations: [], statuses: [], types: [], zones: [], poles: [], users: [] };

function MaintenancePage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formState, setFormState] = useState(null);   // { report? }
  const [detail, setDetail] = useState(null);
  const [assignState, setAssignState] = useState(null);
  const [statusState, setStatusState] = useState(null); // { report, preset }
  const [cancelState, setCancelState] = useState(null);
  const [auditState, setAuditState] = useState(null);   // { audit, report }
  const [timelineState, setTimelineState] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, sum] = await Promise.all([
        maintenanceApi.getMaintenanceReports(filters),
        maintenanceApi.getMaintenanceSummary()
      ]);
      setRows(Array.isArray(list) ? list : []);
      setSummary(sum || {});
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los reportes.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadCatalogs = useCallback(async () => {
    try {
      const c = await maintenanceApi.getCatalogs();
      setCatalogs({ ...EMPTY_CATALOGS, ...c });
    } catch (_) { /* no rompe la página */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCatalogs(); }, [loadCatalogs]);

  const onFilter = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const refreshDetailIfOpen = async (id) => {
    if (detail?.maintenance_report_id === id) {
      try { setDetail(await maintenanceApi.getMaintenanceById(id)); }
      catch (_) { /* noop */ }
    }
  };

  const openDetail = async (row) => {
    try { setDetail(await maintenanceApi.getMaintenanceById(row.maintenance_report_id)); }
    catch (e) { setError(e.message || 'No se pudo abrir el detalle.'); }
  };

  const submitForm = async (payload, id) => {
    if (id) await maintenanceApi.updateMaintenanceReport(id, payload);
    else await maintenanceApi.createMaintenanceReport(payload);
    setFormState(null);
    await load();
    if (id) await refreshDetailIfOpen(id);
  };

  const submitAssign = async (payload) => {
    const id = assignState.maintenance_report_id;
    await maintenanceApi.assignMaintenance(id, payload);
    setAssignState(null);
    await Promise.all([load(), refreshDetailIfOpen(id)]);
  };

  const submitStatus = async (payload) => {
    const id = statusState.report.maintenance_report_id;
    await maintenanceApi.changeMaintenanceStatus(id, payload);
    setStatusState(null);
    await Promise.all([load(), refreshDetailIfOpen(id)]);
  };

  const submitClose = async (report) => {
    setStatusState({ report, preset: 'closed' });
  };

  const submitCancel = async (payload) => {
    const id = cancelState.maintenance_report_id;
    await maintenanceApi.cancelMaintenance(id, payload);
    setCancelState(null);
    await Promise.all([load(), refreshDetailIfOpen(id)]);
  };

  const openTrace = async (row) => {
    try {
      const audit = await maintenanceApi.getMaintenanceAudit(row.maintenance_report_id);
      setAuditState({ audit, report: row });
    } catch (e) {
      setError(e.message || 'No se pudo cargar la trazabilidad.');
    }
  };

  const openTimeline = async (row) => {
    try {
      const timeline = await maintenanceApi.getMaintenanceTimeline(row.maintenance_report_id);
      setTimelineState({ timeline, report: row });
    } catch (e) {
      setError(e.message || 'No se pudo cargar la línea de tiempo.');
    }
  };

  return (
    <section className="poles-page maintenance-page">
      <MaintenanceHeader
        summary={summary}
        loading={loading}
        onCreate={() => setFormState({})}
        onRefresh={load}
      />

      <MaintenanceSummaryCards summary={summary} />

      <MaintenanceFilters filters={filters} onChange={onFilter} catalogs={catalogs} />

      {error && (
        <div className="poles-error-banner">
          <AlertTriangle size={14} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}

      {loading ? (
        <div className="poles-table-wrap poles-empty">
          <Activity size={16} className="spin" /> Cargando reportes…
        </div>
      ) : (
        <MaintenanceTable
          rows={rows}
          onDetail={openDetail}
          onEdit={(r) => setFormState({ report: r })}
          onAssign={(r) => setAssignState(r)}
          onStatus={(r) => setStatusState({ report: r })}
          onClose={(r) => submitClose(r)}
          onCancel={(r) => setCancelState(r)}
          onTrace={openTrace}
        />
      )}

      {formState && (
        <MaintenanceFormModal
          report={formState.report}
          catalogs={catalogs}
          onClose={() => setFormState(null)}
          onSubmit={submitForm}
        />
      )}

      {detail && (
        <MaintenanceDetailModal
          report={detail}
          onClose={() => setDetail(null)}
          onEdit={(r) => { setDetail(null); setFormState({ report: r }); }}
          onAssign={() => setAssignState(detail)}
          onWorkOrder={() => setAssignState(detail)}
          onStatus={(preset) => setStatusState({ report: detail, preset })}
          onCloseReport={() => submitClose(detail)}
          onCancel={() => setCancelState(detail)}
          onTrace={() => openTrace(detail)}
          onTimeline={() => openTimeline(detail)}
        />
      )}

      {assignState && (
        <MaintenanceAssignModal
          report={assignState}
          catalogs={catalogs}
          onClose={() => setAssignState(null)}
          onSubmit={submitAssign}
        />
      )}

      {statusState && (
        <MaintenanceStatusModal
          report={statusState.report}
          presetStatus={statusState.preset}
          onClose={() => setStatusState(null)}
          onSubmit={submitStatus}
        />
      )}

      {cancelState && (
        <MaintenanceCancelModal
          report={cancelState}
          onClose={() => setCancelState(null)}
          onSubmit={submitCancel}
        />
      )}

      {auditState && (
        <MaintenanceAuditModal
          audit={auditState.audit}
          report={auditState.report}
          onClose={() => setAuditState(null)}
        />
      )}

      {timelineState && (
        <MaintenanceTimeline
          timeline={timelineState.timeline}
          report={timelineState.report}
          onClose={() => setTimelineState(null)}
        />
      )}
    </section>
  );
}

export default MaintenancePage;
