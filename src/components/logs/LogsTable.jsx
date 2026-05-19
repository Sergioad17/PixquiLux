import { Eye, ExternalLink, History } from 'lucide-react';
import LogTypeBadge from './LogTypeBadge.jsx';
import LogSourceBadge from './LogSourceBadge.jsx';
import { actionLabel, formatTimeShort, formatDateShort, SEVERITY_TONE, SEVERITY_LABEL } from './logsConstants.js';

function severityCellFromRow(row) {
  const sev = row.severity_code || row.metadata?.severity_code;
  if (!sev) return <span className="pole-soft">—</span>;
  const tone = SEVERITY_TONE[sev] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {row.severity_name || SEVERITY_LABEL[sev] || sev}
    </span>
  );
}

function LogsTable({ rows = [], onDetail, onRelated, onTimeline }) {
  if (!rows.length) {
    return (
      <div className="poles-table-wrap poles-empty">
        No hay registros que coincidan con los filtros.
      </div>
    );
  }

  return (
    <div className="poles-table-wrap">
      <table className="poles-table">
        <thead>
          <tr>
            <th>Fecha y hora</th>
            <th>Módulo</th>
            <th>Acción</th>
            <th>Descripción</th>
            <th>Origen</th>
            <th>Usuario</th>
            <th>Poste</th>
            <th>Zona</th>
            <th>Riesgo</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.system_audit_log_id}>
              <td>
                <div className="logs-time-cell">
                  <strong>{formatTimeShort(r.created_at)}</strong>
                  <small>{formatDateShort(r.created_at)} · #{r.system_audit_log_id}</small>
                </div>
              </td>
              <td><LogTypeBadge module={r.module_name} /></td>
              <td>{actionLabel(r.action)}</td>
              <td>
                <div className="logs-cell-event">
                  <strong>{actionLabel(r.action)}</strong>
                  <small>{r.description}</small>
                </div>
              </td>
              <td><LogSourceBadge source={r.source} /></td>
              <td className="poles-soft">{r.user_name || '—'}</td>
              <td className="mono-cell">{r.pole_code || '—'}</td>
              <td>{r.zone_name || '—'}</td>
              <td>{severityCellFromRow(r)}</td>
              <td>
                <div className="poles-row-actions">
                  <button type="button" title="Ver detalle" onClick={() => onDetail(r)}>
                    <Eye size={14} />
                  </button>
                  <button type="button" title="Ver elemento relacionado" onClick={() => onRelated(r)}>
                    <ExternalLink size={14} />
                  </button>
                  <button type="button" title="Ver línea de tiempo" onClick={() => onTimeline(r)}>
                    <History size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LogsTable;
