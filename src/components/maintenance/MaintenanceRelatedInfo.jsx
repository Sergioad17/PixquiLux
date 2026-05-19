function formatDate(d) {
  if (!d) return '—';
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? '—' : t.toLocaleString();
}

function MaintenanceRelatedInfo({ report }) {
  const ps = report.pole_state;
  return (
    <section className="maintenance-related-grid">
      <div className="maintenance-related-block">
        <h4 className="maintenance-section-title">Relaciones</h4>
        <ul className="maintenance-kv">
          <li><span>Poste</span><strong>{report.pole_code || '—'}{report.pole_label ? ` · ${report.pole_label}` : ''}</strong></li>
          <li><span>Zona</span><strong>{report.zone_name || '—'}</strong></li>
          <li><span>Alerta</span><strong>{report.related_event_id ? `#${report.related_event_id}` : '—'}</strong></li>
          <li><span>Diagnóstico</span><strong>{report.related_diagnostic_id ? `#${report.related_diagnostic_id}` : '—'}</strong></li>
          <li><span>Creado por</span><strong>{report.created_by || 'Sistema'}</strong></li>
          <li><span>Responsable</span><strong>{report.assigned_to || 'Sin asignar'}</strong></li>
        </ul>
      </div>

      <div className="maintenance-related-block">
        <h4 className="maintenance-section-title">Datos del poste</h4>
        {ps ? (
          <ul className="maintenance-kv">
            <li><span>Código</span><strong>{ps.pole_code}</strong></li>
            <li><span>Modelo</span><strong>{ps.model_name}</strong></li>
            <li><span>Estado</span><strong>{ps.pole_status_name}</strong></li>
            <li><span>Intensidad</span><strong>{ps.light_intensity_percent ?? '—'}%</strong></li>
            <li><span>Comunicación</span><strong>{ps.communication_online ? 'En línea' : 'Sin conexión'}</strong></li>
            <li><span>Riesgo</span><strong>{ps.risk_score ?? '—'}</strong></li>
            <li><span>Última telemetría</span><strong>{formatDate(ps.last_telemetry_at)}</strong></li>
          </ul>
        ) : (
          <p className="pole-soft">Sin poste asociado.</p>
        )}
        {Array.isArray(report.pole_devices) && report.pole_devices.length > 0 && (
          <div className="maintenance-device-chips">
            {report.pole_devices.map((d) => (
              <span key={d.device_id} className="pole-badge pole-badge-soft" title={d.device_status_name}>
                {d.type_name}: {d.device_status_name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="maintenance-related-block">
        <h4 className="maintenance-section-title">Seguimiento</h4>
        <ul className="maintenance-kv">
          <li><span>Estado</span><strong>{report.status_name}</strong></li>
          <li><span>Programado</span><strong>{report.scheduled_for ? formatDate(report.scheduled_for) : '—'}</strong></li>
          <li><span>Inicio</span><strong>{formatDate(report.started_at)}</strong></li>
          <li><span>Atención</span><strong>{formatDate(report.completed_at)}</strong></li>
          <li><span>Cierre</span><strong>{formatDate(report.closed_at)}</strong></li>
          <li><span>Nota cierre</span><strong>{report.closure_note || '—'}</strong></li>
          {report.cancel_reason && <li><span>Cancelación</span><strong>{report.cancel_reason}</strong></li>}
        </ul>
      </div>
    </section>
  );
}

export default MaintenanceRelatedInfo;
