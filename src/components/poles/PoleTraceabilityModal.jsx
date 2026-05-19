import { useMemo, useState } from 'react';
import { X, Filter } from 'lucide-react';

const ACTION_LABELS = {
  pole_registered: 'Poste registrado',
  pole_updated: 'Poste editado',
  pole_disabled: 'Poste dado de baja',
  status_changed: 'Estado cambiado',
  intensity_changed: 'Intensidad cambiada'
};

function actionLabel(action) {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  if (action?.startsWith('sim_')) return `Simulación: ${action.replace('sim_', '').replaceAll('_', ' ')}`;
  return action;
}

function PoleTraceabilityModal({ pole, onClose }) {
  const [actionFilter, setActionFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [userFilter, setUserFilter] = useState('');

  if (!pole) return null;

  const audit = pole.audit || [];

  const distinctActions = useMemo(
    () => Array.from(new Set(audit.map((a) => a.action))).sort(),
    [audit]
  );
  const distinctUsers = useMemo(
    () => Array.from(new Set(audit.map((a) => a.user_name).filter(Boolean))).sort(),
    [audit]
  );

  const filtered = useMemo(() => audit.filter((a) => {
    if (actionFilter && a.action !== actionFilter) return false;
    if (userFilter && a.user_name !== userFilter) return false;
    if (from && new Date(a.created_at) < new Date(from)) return false;
    if (to && new Date(a.created_at) > new Date(to)) return false;
    return true;
  }), [audit, actionFilter, userFilter, from, to]);

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-trace-modal">
        <div className="pole-modal-head">
          <div>
            <h3>Trazabilidad — {pole.pole_code}</h3>
            <p className="pole-modal-subtitle">{pole.public_label || 'Sin etiqueta'}</p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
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
            <article key={a.pole_audit_log_id} className="pole-trace-item">
              <header>
                <strong>{actionLabel(a.action)}</strong>
                <span className="pole-soft">{new Date(a.created_at).toLocaleString()}</span>
              </header>
              <p className="pole-soft">
                {a.user_name || 'Sistema'} · {a.description || '—'}
              </p>
              {(a.previous_data || a.new_data) && (
                <div className="pole-trace-data">
                  <div>
                    <small>Antes</small>
                    <pre>{a.previous_data ? JSON.stringify(a.previous_data, null, 2) : '—'}</pre>
                  </div>
                  <div>
                    <small>Después</small>
                    <pre>{a.new_data ? JSON.stringify(a.new_data, null, 2) : '—'}</pre>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default PoleTraceabilityModal;
