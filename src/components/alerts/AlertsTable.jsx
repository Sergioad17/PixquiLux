import { Eye, Check, ClipboardList, CheckCircle2, XCircle, Wrench, History, RotateCcw } from 'lucide-react';
import AlertSeverityBadge from './AlertSeverityBadge';
import AlertStatusBadge from './AlertStatusBadge';

const CATEGORY_LABEL = {
  alumbrado: 'Alumbrado',
  seguridad: 'Seguridad',
  ruta: 'Ruta',
  energia: 'Energía',
  mantenimiento: 'Mantenimiento',
  sistema: 'Sistema'
};

function formatRelative(iso) {
  if (!iso) return '-';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '-';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Hace segundos';
  if (min < 60) return `Hace ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Hace ${hr} h`;
  const days = Math.floor(hr / 24);
  return `Hace ${days} d`;
}

function AlertsTable({ rows, onDetail, onStatus, onMaintenance, onTrace }) {
  if (!rows.length) {
    return (
      <div className="poles-table-wrap poles-empty">
        No hay alertas que coincidan con los filtros.
      </div>
    );
  }

  return (
    <div className="poles-table-wrap">
      <table className="poles-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Evento</th>
            <th>Categoría</th>
            <th>Zona</th>
            <th>Poste</th>
            <th>Severidad</th>
            <th>Estado</th>
            <th>Ocurrida</th>
            <th>Revisión</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const closed = r.status_code === 'resolved' || r.status_code === 'false_positive';
            const canAcknowledge = r.status_code === 'open';
            const canInReview = ['open', 'acknowledged'].includes(r.status_code);
            const canResolve = ['open', 'acknowledged', 'in_review'].includes(r.status_code);
            const canFalsePositive = ['open', 'acknowledged', 'in_review'].includes(r.status_code);
            const canReopen = ['resolved', 'false_positive'].includes(r.status_code);
            const canCreateMaintenance = !closed;

            return (
              <tr key={r.event_id} className={closed ? 'poles-row-disabled' : ''}>
                <td className="mono-cell">#{r.event_id}</td>
                <td>
                  <div className="alerts-cell-event">
                    <span>{r.event_name}</span>
                    <small>{r.title}</small>
                  </div>
                </td>
                <td>{CATEGORY_LABEL[r.category] || r.category}</td>
                <td>{r.zone_name || '-'}</td>
                <td className="mono-cell">{r.pole_code || '-'}</td>
                <td><AlertSeverityBadge code={r.severity_code} name={r.severity_name} /></td>
                <td><AlertStatusBadge code={r.status_code} name={r.status_name} /></td>
                <td className="poles-soft">{formatRelative(r.occurred_at)}</td>
                <td>
                  {r.requires_human_review
                    ? <span className="pole-badge pole-badge-warn">Humana</span>
                    : <span className="pole-badge pole-badge-soft">Automática</span>}
                </td>
                <td>
                  <div className="poles-row-actions">
                    <button type="button" title="Ver detalle" onClick={() => onDetail(r)}>
                      <Eye size={14} />
                    </button>
                    <button type="button" title="Reconocer" onClick={() => onStatus(r, 'acknowledged')} disabled={!canAcknowledge}>
                      <Check size={14} />
                    </button>
                    <button type="button" title="En revisión" onClick={() => onStatus(r, 'in_review')} disabled={!canInReview}>
                      <ClipboardList size={14} />
                    </button>
                    <button type="button" title="Resolver" onClick={() => onStatus(r, 'resolved')} disabled={!canResolve}>
                      <CheckCircle2 size={14} />
                    </button>
                    <button type="button" title="Falso positivo" onClick={() => onStatus(r, 'false_positive')} disabled={!canFalsePositive}>
                      <XCircle size={14} />
                    </button>
                    <button type="button" title="Reabrir" onClick={() => onStatus(r, 'open')} disabled={!canReopen}>
                      <RotateCcw size={14} />
                    </button>
                    <button type="button" title="Crear mantenimiento" onClick={() => onMaintenance(r)} disabled={!canCreateMaintenance}>
                      <Wrench size={14} />
                    </button>
                    <button type="button" title="Trazabilidad" onClick={() => onTrace(r)}>
                      <History size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default AlertsTable;
