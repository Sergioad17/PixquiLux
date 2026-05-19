import { Eye, Pencil, UserPlus, RefreshCcw, CheckCircle2, XCircle, History } from 'lucide-react';
import MaintenanceStatusBadge from './MaintenanceStatusBadge';
import MaintenancePriorityBadge from './MaintenancePriorityBadge';
import MaintenanceTypeBadge from './MaintenanceTypeBadge';

const SOURCE_LABEL = {
  manual: 'Manual',
  alerta: 'Alerta',
  diagnostico: 'Diagnóstico',
  sensor: 'Sensor',
  camara: 'Cámara',
  sistema: 'Sistema',
  simulacion: 'Simulación'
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
  return `Hace ${Math.floor(hr / 24)} d`;
}

function MaintenanceTable({ rows, onDetail, onEdit, onAssign, onStatus, onClose, onCancel, onTrace }) {
  if (!rows.length) {
    return (
      <div className="poles-table-wrap poles-empty">
        No hay reportes que coincidan con los filtros.
      </div>
    );
  }

  return (
    <div className="poles-table-wrap">
      <table className="poles-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Tipo de falla</th>
            <th>Poste</th>
            <th>Zona</th>
            <th>Prioridad</th>
            <th>Estado</th>
            <th>Origen</th>
            <th>Responsable</th>
            <th>Reporte</th>
            <th>Actualizado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const closed = ['closed', 'cancelled'].includes(r.status_code);
            const canComplete = ['assigned', 'in_progress', 'in_review'].includes(r.status_code);
            return (
              <tr key={r.maintenance_report_id} className={closed ? 'poles-row-disabled' : ''}>
                <td className="mono-cell">#{r.maintenance_report_id}</td>
                <td><MaintenanceTypeBadge code={r.type_code} name={r.type_name} /></td>
                <td className="mono-cell">{r.pole_code || '-'}</td>
                <td>{r.zone_name || '-'}</td>
                <td><MaintenancePriorityBadge priority={r.priority} /></td>
                <td><MaintenanceStatusBadge code={r.status_code} name={r.status_name} /></td>
                <td className="poles-soft">{SOURCE_LABEL[r.source] || r.source || 'Manual'}</td>
                <td>{r.assigned_to || <span className="poles-soft">Sin asignar</span>}</td>
                <td className="poles-soft">{formatRelative(r.reported_at)}</td>
                <td className="poles-soft">{formatRelative(r.updated_at)}</td>
                <td>
                  <div className="poles-row-actions">
                    <button type="button" title="Ver detalle" onClick={() => onDetail(r)}>
                      <Eye size={14} />
                    </button>
                    <button type="button" title="Editar" onClick={() => onEdit(r)} disabled={closed}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" title="Asignar" onClick={() => onAssign(r)} disabled={closed}>
                      <UserPlus size={14} />
                    </button>
                    <button type="button" title="Cambiar estado" onClick={() => onStatus(r)} disabled={closed}>
                      <RefreshCcw size={14} />
                    </button>
                    <button type="button" title="Cerrar" onClick={() => onClose(r)} disabled={closed || !canComplete}>
                      <CheckCircle2 size={14} />
                    </button>
                    <button type="button" title="Cancelar" onClick={() => onCancel(r)} disabled={closed}>
                      <XCircle size={14} />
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

export default MaintenanceTable;
