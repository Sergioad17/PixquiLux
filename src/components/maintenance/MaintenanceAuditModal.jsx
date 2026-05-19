import { useMemo, useState } from 'react';
import { X, Filter } from 'lucide-react';

const ACTION_LABEL = {
  report_created: 'Reporte creado',
  report_updated: 'Reporte editado',
  report_assigned: 'Reporte asignado',
  priority_changed: 'Prioridad modificada',
  work_order_created: 'Orden de trabajo creada',
  work_order_updated: 'Orden de trabajo actualizada',
  status_in_review: 'En revisión',
  status_assigned: 'Asignado',
  status_in_progress: 'En proceso',
  status_completed: 'Reporte atendido',
  status_closed: 'Reporte cerrado',
  status_cancelled: 'Reporte cancelado'
};

function actionLabel(a) {
  return ACTION_LABEL[a] || a;
}

function MaintenanceAuditModal({ audit, report, onClose }) {
  const list = Array.isArray(audit) ? audit : [];
  const [actionFilter, setActionFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const distinctActions = useMemo(
    () => Array.from(new Set(list.map((a) => a.action))).sort(), [list]);
  const distinctUsers = useMemo(
    () => Array.from(new Set(list.map((a) => a.user_name).filter(Boolean))).sort(), [list]);

  const filtered = useMemo(() => list.filter((a) => {
    if (actionFilter && a.action !== actionFilter) return false;
    if (userFilter && a.user_name !== userFilter) return false;
    if (from && new Date(a.created_at) < new Date(from)) return false;
    if (to && new Date(a.created_at) > new Date(to)) return false;
    return true;
  }), [list, actionFilter, userFilter, from, to]);

  if (!audit) return null;

  return (
    <div className="maintenance-modal-backdrop maintenance-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="maintenance-modal-card maintenance-modal-card-md" onMouseDown={(e) => e.stopPropagation()}>
        <div className="maintenance-modal-head">
          <div>
            <h3>Trazabilidad {report ? `· Reporte #${report.maintenance_report_id}` : ''}</h3>
            <p className="maintenance-modal-subtitle">
              {report?.type_name || 'Bitácora completa del mantenimiento'}
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <div className="pole-trace-filters">
          <Filter size={14} />
          <label>
            <span>Acción</span>
            <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="">Todas</option>
              {distinctActions.map((a) => <option key={a} value={a}>{actionLabel(a)}</option>)}
            </select>
          </label>
          <label>
            <span>Usuario</span>
            <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
              <option value="">Todos</option>
              {distinctUsers.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>
          <label>
            <span>Desde</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            <span>Hasta</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>

        <div className="pole-trace-list">
          {!filtered.length ? (
            <p className="pole-tab-empty">No hay registros para los filtros aplicados.</p>
          ) : filtered.map((a) => (
            <article key={a.maintenance_audit_log_id} className="pole-trace-item">
              <header>
                <strong>{actionLabel(a.action)}</strong>
                <span className="pole-soft">{new Date(a.created_at).toLocaleString()}</span>
              </header>
              <p className="pole-soft">{a.user_name || 'Sistema'} · {a.description || '—'}</p>
              {a.previous_data?.status_code && a.new_data?.status_code && (
                <p className="pole-soft">
                  Estado: {a.previous_data.status_code} → {a.new_data.status_code}
                </p>
              )}
              {a.previous_data?.priority && a.new_data?.priority && (
                <p className="pole-soft">
                  Prioridad: {a.previous_data.priority} → {a.new_data.priority}
                </p>
              )}
              {a.new_data && Object.keys(a.new_data).length > 0 && (
                <pre className="maintenance-trace-meta">{JSON.stringify(a.new_data, null, 2)}</pre>
              )}
            </article>
          ))}
        </div>

        <div className="maintenance-modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default MaintenanceAuditModal;
