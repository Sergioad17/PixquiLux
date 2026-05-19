import { useMemo, useState } from 'react';
import { X, Filter } from 'lucide-react';

const ACTION_LABEL = {
  alert_created: 'Alerta creada',
  severity_changed: 'Severidad cambiada',
  maintenance_created_from_alert: 'Mantenimiento creado',
  lighting_command_from_alert: 'Comando de iluminación',
  status_open: 'Reapertura',
  status_acknowledged: 'Reconocida',
  status_in_review: 'En revisión',
  status_resolved: 'Resuelta',
  status_false_positive: 'Falso positivo'
};

function actionLabel(a) {
  return ACTION_LABEL[a] || a;
}

function AlertTraceabilityModal({ audit, alert, onClose }) {
  const list = Array.isArray(audit) ? audit : [];
  const [actionFilter, setActionFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [userFilter, setUserFilter] = useState('');

  const distinctActions = useMemo(
    () => Array.from(new Set(list.map((a) => a.action))).sort(),
    [list]
  );
  const distinctUsers = useMemo(
    () => Array.from(new Set(list.map((a) => a.user_name).filter(Boolean))).sort(),
    [list]
  );

  const filtered = useMemo(() => list.filter((a) => {
    if (actionFilter && a.action !== actionFilter) return false;
    if (userFilter && a.user_name !== userFilter) return false;
    if (from && new Date(a.created_at) < new Date(from)) return false;
    if (to && new Date(a.created_at) > new Date(to)) return false;
    return true;
  }), [list, actionFilter, userFilter, from, to]);

  if (!audit) return null;

  return (
    <div
      className="alerts-modal-backdrop alerts-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="alerts-modal-card alerts-modal-card-md" onMouseDown={(e) => e.stopPropagation()}>
        <div className="alerts-modal-head">
          <div>
            <h3>Trazabilidad {alert ? `· Alerta #${alert.event_id}` : ''}</h3>
            <p className="alerts-modal-subtitle">
              {alert?.event_name || 'Bitácora completa de la alerta'}
            </p>
          </div>
          <button type="button" className="alerts-modal-close" onClick={onClose} aria-label="Cerrar">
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
            <article key={a.alert_audit_log_id} className="pole-trace-item">
              <header>
                <strong>{actionLabel(a.action)}</strong>
                <span className="pole-soft">{new Date(a.created_at).toLocaleString()}</span>
              </header>
              <p className="pole-soft">
                {a.user_name || 'Sistema'} · {a.description || '—'}
              </p>
              {(a.previous_status_code || a.new_status_code) && (
                <p className="pole-soft">
                  Estado: {a.previous_status_code || '—'} → {a.new_status_code || '—'}
                </p>
              )}
              {(a.previous_severity_code || a.new_severity_code) && a.action === 'severity_changed' && (
                <p className="pole-soft">
                  Severidad: {a.previous_severity_code || '—'} → {a.new_severity_code || '—'}
                </p>
              )}
              {a.metadata && Object.keys(a.metadata).length > 0 && (
                <pre className="alert-trace-meta">{JSON.stringify(a.metadata, null, 2)}</pre>
              )}
            </article>
          ))}
        </div>

        <div className="alerts-modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default AlertTraceabilityModal;
