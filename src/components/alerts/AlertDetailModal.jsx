import { X, History } from 'lucide-react';
import AlertSeverityBadge from './AlertSeverityBadge';
import AlertStatusBadge from './AlertStatusBadge';
import AlertRelatedInfo from './AlertRelatedInfo';
import AlertQuickActions from './AlertQuickActions';

const CATEGORY_LABEL = {
  alumbrado: 'Alumbrado',
  seguridad: 'Seguridad',
  ruta: 'Ruta',
  energia: 'Energía',
  mantenimiento: 'Mantenimiento',
  sistema: 'Sistema'
};

function formatDate(d) {
  if (!d) return '—';
  const ts = new Date(d);
  return Number.isNaN(ts.getTime()) ? '—' : ts.toLocaleString();
}

function AlertDetailModal({ alert, onClose, onStatus, onLighting, onTrace, onMaintenance }) {
  if (!alert) return null;

  return (
    <div
      className="alerts-modal-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="alerts-modal-card alerts-modal-card-lg" onMouseDown={(e) => e.stopPropagation()}>
        <div className="alerts-modal-head">
          <div>
            <div className="alerts-detail-title-row">
              <h3>Alerta #{alert.event_id}</h3>
              <AlertSeverityBadge code={alert.severity_code} name={alert.severity_name} />
              <AlertStatusBadge code={alert.status_code} name={alert.status_name} />
              {alert.requires_human_review && (
                <span className="pole-badge pole-badge-warn">Requiere revisión humana</span>
              )}
            </div>
            <p className="alerts-modal-subtitle">
              {alert.event_name} · {CATEGORY_LABEL[alert.category] || alert.category}
            </p>
          </div>
          <button type="button" className="alerts-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <section className="alerts-detail-summary">
          <h4>{alert.title}</h4>
          <p className="pole-soft">{alert.description || 'Sin descripción adicional.'}</p>
          <div className="alerts-detail-times">
            <span><strong>Ocurrida:</strong> {formatDate(alert.occurred_at)}</span>
            <span><strong>Reconocida:</strong> {formatDate(alert.acknowledged_at)}</span>
            <span><strong>Resuelta:</strong> {formatDate(alert.resolved_at)}</span>
          </div>
        </section>

        <AlertRelatedInfo alert={alert} />

        {Array.isArray(alert.maintenance_reports) && alert.maintenance_reports.length > 0 && (
          <section>
            <h4 className="alerts-detail-section-title">Mantenimientos relacionados</h4>
            <ul className="pole-event-list">
              {alert.maintenance_reports.map((m) => (
                <li key={m.maintenance_report_id} className="pole-event-item">
                  <div className="pole-event-head">
                    <strong>{m.title}</strong>
                    <span className="pole-badge pole-badge-soft">{m.maintenance_status_name}</span>
                  </div>
                  <p className="pole-soft">
                    Prioridad {m.priority} · {formatDate(m.reported_at)}
                  </p>
                  {m.description && <p className="pole-soft">{m.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h4 className="alerts-detail-section-title">Acciones rápidas</h4>
          <AlertQuickActions
            alert={alert}
            onStatus={onStatus}
            onLighting={onLighting}
            onMaintenance={onMaintenance}
          />
        </section>

        <div className="alerts-modal-actions">
          <button type="button" onClick={onTrace}>
            <History size={14} /> Ver trazabilidad
          </button>
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default AlertDetailModal;
