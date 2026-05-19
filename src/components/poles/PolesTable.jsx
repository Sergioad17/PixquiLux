import { Eye, Edit, History, PlayCircle, Wrench, Trash2, Check, Minus } from 'lucide-react';
import PoleStatusBadge from './PoleStatusBadge';
import PoleTypeBadge from './PoleTypeBadge';

const RISK_LABEL = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', critico: 'Crítico' };
const RISK_TONE  = { bajo: 'ok',  medio: 'warn', alto: 'warn', critico: 'critical' };

function YesNo({ on }) {
  return on
    ? <Check size={14} className="poles-icon-on" strokeWidth={2} />
    : <Minus size={14} className="poles-icon-off" strokeWidth={2} />;
}

function formatRelative(iso) {
  if (!iso) return '—';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '—';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Hace segundos';
  if (min < 60) return `Hace ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Hace ${hr} h`;
  const days = Math.floor(hr / 24);
  return `Hace ${days} d`;
}

function PolesTable({ rows, onView, onEdit, onTrace, onSimulate, onMaintenance, onDelete }) {
  if (!rows.length) {
    return (
      <div className="poles-table-wrap poles-empty">
        No hay postes que coincidan con los filtros actuales.
      </div>
    );
  }

  return (
    <div className="poles-table-wrap">
      <table className="poles-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Etiqueta pública</th>
            <th>Tipo</th>
            <th>Zona</th>
            <th>Estado</th>
            <th>Intensidad</th>
            <th>Riesgo</th>
            <th>Cámara</th>
            <th>Nocturna</th>
            <th>Térmica</th>
            <th>Gateway</th>
            <th>Última conexión</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const tone = RISK_TONE[r.risk_label] || 'neutral';
            return (
              <tr key={r.pole_id} className={r.deleted_at ? 'poles-row-disabled' : ''}>
                <td className="mono-cell">{r.pole_code}</td>
                <td>{r.public_label || '—'}</td>
                <td><PoleTypeBadge poleType={r.pole_type} modelName={r.model_name} compact /></td>
                <td>{r.zone_name || '—'}</td>
                <td><PoleStatusBadge statusCode={r.status_code} statusName={r.status_name} /></td>
                <td className="mono-cell">{r.light_intensity_percent ?? 0}%</td>
                <td>
                  <span className={`pole-badge pole-badge-${tone}`}>
                    {RISK_LABEL[r.risk_label] || 'Bajo'}
                  </span>
                </td>
                <td><YesNo on={r.has_camera} /></td>
                <td><YesNo on={r.has_night_vision} /></td>
                <td><YesNo on={r.has_thermal_vision} /></td>
                <td><YesNo on={r.is_gateway} /></td>
                <td className="poles-soft">{formatRelative(r.last_telemetry_at)}</td>
                <td>
                  <div className="poles-row-actions">
                    <button type="button" title="Ver detalle" onClick={() => onView(r)}>
                      <Eye size={14} />
                    </button>
                    <button type="button" title="Editar" onClick={() => onEdit(r)}>
                      <Edit size={14} />
                    </button>
                    <button type="button" title="Trazabilidad" onClick={() => onTrace(r)}>
                      <History size={14} />
                    </button>
                    <button type="button" title="Simular evento" onClick={() => onSimulate(r)}>
                      <PlayCircle size={14} />
                    </button>
                    <button type="button" title="Mantenimiento" onClick={() => onMaintenance(r)}>
                      <Wrench size={14} />
                    </button>
                    <button type="button" title="Dar de baja" className="poles-action-danger" onClick={() => onDelete(r)}>
                      <Trash2 size={14} />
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

export default PolesTable;
