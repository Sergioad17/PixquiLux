import { X, History, Clock } from 'lucide-react';
import MaintenanceStatusBadge from './MaintenanceStatusBadge';
import MaintenancePriorityBadge from './MaintenancePriorityBadge';
import MaintenanceTypeBadge from './MaintenanceTypeBadge';
import MaintenanceRelatedInfo from './MaintenanceRelatedInfo';
import MaintenanceQuickActions from './MaintenanceQuickActions';

const SOURCE_LABEL = {
  manual: 'Manual', alerta: 'Alerta', diagnostico: 'Diagnóstico',
  sensor: 'Sensor', camara: 'Cámara', sistema: 'Sistema', simulacion: 'Simulación'
};

function formatDate(d) {
  if (!d) return '—';
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? '—' : t.toLocaleString();
}

function MaintenanceDetailModal({
  report, onClose, onEdit, onAssign, onWorkOrder, onStatus,
  onCloseReport, onCancel, onTrace, onTimeline
}) {
  if (!report) return null;

  return (
    <div className="maintenance-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="maintenance-modal-card maintenance-modal-card-lg" onMouseDown={(e) => e.stopPropagation()}>
        <div className="maintenance-modal-head">
          <div>
            <div className="maintenance-detail-title-row">
              <h3>Reporte #{report.maintenance_report_id}</h3>
              <MaintenanceTypeBadge code={report.type_code} name={report.type_name} />
              <MaintenancePriorityBadge priority={report.priority} />
              <MaintenanceStatusBadge code={report.status_code} name={report.status_name} />
            </div>
            <p className="maintenance-modal-subtitle">
              Origen: {SOURCE_LABEL[report.source] || report.source || 'Manual'} · Reportado {formatDate(report.reported_at)}
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <section className="maintenance-detail-summary">
          <h4>{report.title}</h4>
          <p className="pole-soft">{report.description || 'Sin descripción adicional.'}</p>
        </section>

        <MaintenanceRelatedInfo report={report} />

        {Array.isArray(report.work_orders) && report.work_orders.length > 0 && (
          <section>
            <h4 className="maintenance-section-title">Órdenes de trabajo</h4>
            <ul className="pole-event-list">
              {report.work_orders.map((w) => (
                <li key={w.maintenance_work_order_id} className="pole-event-item">
                  <div className="pole-event-head">
                    <strong>OT #{w.maintenance_work_order_id} · {w.assigned_to || 'Sin asignar'}</strong>
                    <span className="pole-badge pole-badge-soft">{w.status_name}</span>
                  </div>
                  <p className="pole-soft">
                    Programada: {w.scheduled_for ? formatDate(w.scheduled_for) : '—'} · Creada {formatDate(w.created_at)}
                  </p>
                  {w.resolution_notes && <p className="pole-soft">{w.resolution_notes}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(report.related_event || report.related_diagnostic) && (
          <section>
            <h4 className="maintenance-section-title">Origen relacionado</h4>
            {report.related_event && (
              <p className="pole-soft">
                Alerta #{report.related_event.event_id} · {report.related_event.title} ·
                {' '}{report.related_event.status_name}
              </p>
            )}
            {report.related_diagnostic && (
              <p className="pole-soft">
                Diagnóstico #{report.related_diagnostic.diagnostic_id} · {report.related_diagnostic.title} ·
                {' '}riesgo {report.related_diagnostic.risk_level}
              </p>
            )}
          </section>
        )}

        <section>
          <h4 className="maintenance-section-title">Acciones rápidas</h4>
          <MaintenanceQuickActions
            report={report}
            onAssign={onAssign}
            onWorkOrder={onWorkOrder}
            onStatus={onStatus}
            onClose={onCloseReport}
            onCancel={onCancel}
          />
        </section>

        <div className="maintenance-modal-actions">
          <button type="button" onClick={() => onEdit(report)} disabled={['closed', 'cancelled'].includes(report.status_code)}>
            Editar reporte
          </button>
          <button type="button" onClick={onTimeline}>
            <Clock size={14} /> Línea de tiempo
          </button>
          <button type="button" onClick={onTrace}>
            <History size={14} /> Trazabilidad
          </button>
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default MaintenanceDetailModal;
