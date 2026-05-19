import { Plus } from 'lucide-react';

const STATUS_TONE = {
  pending: 'warn',
  in_review: 'info',
  assigned: 'info',
  completed: 'ok',
  closed: 'neutral',
  cancelled: 'neutral'
};

function PoleMaintenanceTab({ maintenance = [], onCreate }) {
  return (
    <div className="pole-tab-block">
      <div className="pole-tab-toolbar">
        <span className="pole-soft">{maintenance.length} reporte(s) relacionados</span>
        {onCreate && (
          <button type="button" className="primary-btn" onClick={onCreate}>
            <Plus size={14} /> Crear reporte
          </button>
        )}
      </div>

      {!maintenance.length ? (
        <p className="pole-tab-empty">No hay reportes de mantenimiento.</p>
      ) : (
        <ul className="pole-event-list">
          {maintenance.map((m) => {
            const tone = STATUS_TONE[m.maintenance_status_code] || 'neutral';
            return (
              <li key={m.maintenance_report_id} className="pole-event-item">
                <div className="pole-event-head">
                  <span className={`pole-badge pole-badge-${tone}`}>
                    {m.maintenance_status_name || m.maintenance_status_code}
                  </span>
                  <span className="pole-soft">
                    Prioridad {m.priority} · {new Date(m.reported_at).toLocaleString()}
                  </span>
                </div>
                <h5>{m.title}</h5>
                <p className="pole-soft">{m.description || m.report_type_name}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default PoleMaintenanceTab;
