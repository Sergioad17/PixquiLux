import { X, Lamp, Bell, Route, Stethoscope, Wrench, History } from 'lucide-react';
import LogTypeBadge from './LogTypeBadge.jsx';
import LogSourceBadge from './LogSourceBadge.jsx';
import LogRelatedInfo from './LogRelatedInfo.jsx';
import { actionLabel, formatDateTime } from './logsConstants.js';

function hasData(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

function LogDetailModal({ log, onClose, onTimeline, onNavigate }) {
  if (!log) return null;

  const metaIsObj = log.metadata && typeof log.metadata === 'object';
  const metaPreview = metaIsObj ? Object.fromEntries(
    Object.entries(log.metadata).slice(0, 8)
  ) : log.metadata;

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal log-detail-modal">
        <div className="pole-modal-head">
          <div>
            <div className="alerts-detail-title-row">
              <h3>Registro #{log.system_audit_log_id}</h3>
              <LogTypeBadge module={log.module_name} />
              <LogSourceBadge source={log.source} />
            </div>
            <p className="pole-modal-subtitle">
              {actionLabel(log.action)} · {formatDateTime(log.created_at)}
            </p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <section className="logs-detail-summary">
          <h4>{actionLabel(log.action)}</h4>
          <p>{log.description || 'Sin descripción adicional.'}</p>
          <div className="logs-detail-meta">
            <span><strong>Entidad:</strong> {log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ''}</span>
            <span><strong>Acción:</strong> {log.action}</span>
            <span><strong>Responsable:</strong> {log.user_name || 'Sistema'}</span>
            {log.ip_address && <span><strong>IP:</strong> {log.ip_address}</span>}
          </div>
        </section>

        <LogRelatedInfo log={log} />

        {(hasData(log.previous_data) || hasData(log.new_data)) && (
          <section>
            <h4 className="logs-detail-section-title">Cambio de datos</h4>
            <div className="pole-trace-data">
              <div>
                <small>Datos anteriores</small>
                <pre className="logs-detail-jsonbox">
                  {hasData(log.previous_data) ? JSON.stringify(log.previous_data, null, 2) : 'Sin datos previos.'}
                </pre>
              </div>
              <div>
                <small>Datos nuevos</small>
                <pre className="logs-detail-jsonbox">
                  {hasData(log.new_data) ? JSON.stringify(log.new_data, null, 2) : 'Sin datos nuevos.'}
                </pre>
              </div>
            </div>
          </section>
        )}

        {hasData(metaPreview) && (
          <section>
            <h4 className="logs-detail-section-title">Metadata</h4>
            <pre className="logs-detail-jsonbox">
              {JSON.stringify(metaPreview, null, 2)}
            </pre>
          </section>
        )}

        <div className="logs-detail-actions">
          {log.pole_id && (
            <button type="button" onClick={() => onNavigate?.('pole', log.pole_id)}>
              <Lamp size={14} /> Ver poste
            </button>
          )}
          {log.event_id && (
            <button type="button" onClick={() => onNavigate?.('alert', log.event_id)}>
              <Bell size={14} /> Ver alerta
            </button>
          )}
          {log.route_session_id && (
            <button type="button" onClick={() => onNavigate?.('route', log.route_session_id)}>
              <Route size={14} /> Ver trayecto
            </button>
          )}
          {log.diagnostic_id && (
            <button type="button" onClick={() => onNavigate?.('diagnostic', log.diagnostic_id)}>
              <Stethoscope size={14} /> Ver diagnóstico
            </button>
          )}
          {log.maintenance_report_id && (
            <button type="button" onClick={() => onNavigate?.('maintenance', log.maintenance_report_id)}>
              <Wrench size={14} /> Ver mantenimiento
            </button>
          )}
          <button type="button" onClick={() => onTimeline?.(log)}>
            <History size={14} /> Ver línea de tiempo
          </button>
          <button type="button" className="logs-action-primary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default LogDetailModal;
