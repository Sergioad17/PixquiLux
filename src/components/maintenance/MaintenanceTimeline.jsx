import { X, GitCommitVertical } from 'lucide-react';

const ACTION_LABEL = {
  report_created: 'Reporte creado',
  report_updated: 'Reporte editado',
  report_assigned: 'Responsable asignado',
  priority_changed: 'Prioridad modificada',
  work_order_created: 'Orden de trabajo creada',
  work_order_updated: 'Orden de trabajo actualizada',
  status_in_review: 'En revisión',
  status_assigned: 'Asignado',
  status_in_progress: 'En proceso',
  status_completed: 'Atendido',
  status_closed: 'Cerrado',
  status_cancelled: 'Cancelado'
};

function actionLabel(a) {
  return ACTION_LABEL[a] || a;
}

function MaintenanceTimeline({ timeline, report, onClose }) {
  const list = Array.isArray(timeline) ? timeline : [];

  return (
    <div className="maintenance-modal-backdrop maintenance-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="maintenance-modal-card maintenance-modal-card-md" onMouseDown={(e) => e.stopPropagation()}>
        <div className="maintenance-modal-head">
          <div>
            <h3>Línea de tiempo</h3>
            <p className="maintenance-modal-subtitle">
              {report ? `Reporte #${report.maintenance_report_id} · ${report.type_name}` : 'Recorrido del reporte'}
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {!list.length ? (
          <p className="pole-tab-empty">Aún no hay eventos registrados.</p>
        ) : (
          <ol className="maintenance-timeline">
            {list.map((t, i) => (
              <li key={i} className="maintenance-timeline-item">
                <span className="maintenance-timeline-dot"><GitCommitVertical size={14} /></span>
                <div className="maintenance-timeline-body">
                  <div className="maintenance-timeline-head">
                    <strong>{actionLabel(t.action)}</strong>
                    <span className="pole-soft">{new Date(t.created_at).toLocaleString()}</span>
                  </div>
                  <p className="pole-soft">
                    {t.description || '—'}
                    {t.user_name ? ` · ${t.user_name}` : ` · ${t.source || 'sistema'}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="maintenance-modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

export default MaintenanceTimeline;
