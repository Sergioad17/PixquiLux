import { useEffect, useState } from 'react';
import { X, Activity } from 'lucide-react';
import LogTypeBadge from './LogTypeBadge.jsx';
import LogSourceBadge from './LogSourceBadge.jsx';
import { logsApi } from '../../services/logsApi.js';
import { actionLabel, formatDateTime } from './logsConstants.js';

const ENTITY_LABEL = {
  pole: 'Poste',
  zone: 'Zona',
  system_event: 'Alerta / Evento',
  route_session: 'Trayecto',
  maintenance_report: 'Mantenimiento',
  diagnostic: 'Diagnóstico',
  notification: 'Notificación',
  system: 'Sistema'
};

/**
 * Línea de tiempo de un elemento del sistema. Consulta system_audit_logs
 * agrupados por entity_type/entity_id y los muestra cronológicamente.
 */
function LogTimeline({ entityType, entityId, title, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entityType || !entityId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    logsApi.getEntityTimeline({ entity_type: entityType, entity_id: entityId, limit: 200 })
      .then((data) => { if (!cancelled) setRows(Array.isArray(data) ? data : []); })
      .catch((e) => { if (!cancelled) setError(e.message || 'No se pudo cargar la línea de tiempo.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [entityType, entityId]);

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal log-timeline-modal">
        <div className="pole-modal-head">
          <div>
            <h3>Línea de tiempo</h3>
            <p className="pole-modal-subtitle">
              {ENTITY_LABEL[entityType] || entityType} #{entityId}
              {title ? ` · ${title}` : ''}
            </p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {loading && (
          <div className="logs-timeline-empty">
            <Activity size={14} className="spin" /> Cargando línea de tiempo…
          </div>
        )}

        {error && !loading && (
          <div className="poles-error-banner">
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && (
          rows.length === 0 ? (
            <p className="logs-timeline-empty">No hay registros para este elemento todavía.</p>
          ) : (
            <div className="logs-timeline">
              {rows.map((r) => (
                <article key={r.system_audit_log_id} className="logs-timeline-item">
                  <header>
                    <strong>{actionLabel(r.action)}</strong>
                    <span className="pole-soft">{formatDateTime(r.created_at)}</span>
                  </header>
                  <p>{r.description}</p>
                  <div className="logs-timeline-tags">
                    <LogTypeBadge module={r.module_name} />
                    <LogSourceBadge source={r.source} />
                    {r.user_name && <span className="pole-badge pole-badge-soft">{r.user_name}</span>}
                    {r.pole_code && <span className="pole-badge pole-badge-info">{r.pole_code}</span>}
                  </div>
                </article>
              ))}
            </div>
          )
        )}

        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default LogTimeline;
