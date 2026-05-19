import { Lamp, MapPin, Bell, Route, Stethoscope, Wrench, Send, User, Cpu, Globe } from 'lucide-react';
import { SEVERITY_LABEL } from './logsConstants.js';

function Row({ icon, label, value }) {
  const empty = value === null || value === undefined || value === '' || value === '—' || value === '-';

  return (
    <div className="logs-related-row">
      <span className="logs-related-label">{icon}{label}</span>
      <span className={`logs-related-value ${empty ? 'logs-related-value-empty' : ''}`}>
        {empty ? 'Sin dato' : value}
      </span>
    </div>
  );
}

function LogRelatedInfo({ log }) {
  if (!log) return null;

  const hasContext =
    log.pole_id || log.zone_id || log.event_id ||
    log.route_session_id || log.maintenance_report_id || log.diagnostic_id;

  return (
    <div className="logs-related-grid">
      <section className="logs-related-card">
        <h4>Contexto</h4>
        {hasContext ? (
          <>
            <Row icon={<Lamp size={14} />} label="Poste"
                 value={log.pole_code ? `${log.pole_code}${log.pole_label ? ` · ${log.pole_label}` : ''}` : '—'} />
            <Row icon={<MapPin size={14} />} label="Zona" value={log.zone_name || '—'} />
            <Row icon={<Bell size={14} />} label="Alerta"
                 value={log.event_id ? `#${log.event_id}${log.event_name ? ` · ${log.event_name}` : ''}` : '—'} />
            <Row icon={<Route size={14} />} label="Trayecto"
                 value={log.route_session_id ? `#${log.route_session_id}` : '—'} />
            <Row icon={<Stethoscope size={14} />} label="Diagnóstico"
                 value={log.diagnostic_id ? `#${log.diagnostic_id}${log.diagnostic_title ? ` · ${log.diagnostic_title}` : ''}` : '—'} />
            <Row icon={<Wrench size={14} />} label="Mantenimiento"
                 value={log.maintenance_report_id ? `#${log.maintenance_report_id}${log.maintenance_title ? ` · ${log.maintenance_title}` : ''}` : '—'} />
            <Row icon={<Send size={14} />} label="Notificación"
                 value={log.metadata?.notification_id ? `#${log.metadata.notification_id}` : '—'} />
          </>
        ) : (
          <p className="logs-related-empty">Este registro no está vinculado a una entidad específica.</p>
        )}
      </section>

      <section className="logs-related-card">
        <h4>Auditoría técnica</h4>
        <Row icon={<User size={14} />} label="Responsable" value={log.user_name || 'Sistema'} />
        <Row icon={<Cpu size={14} />} label="Origen" value={log.source || '—'} />
        <Row icon={<Globe size={14} />} label="IP" value={log.ip_address || '—'} />
        <Row icon={<Bell size={14} />} label="Severidad evento"
             value={log.severity_code ? (log.severity_name || SEVERITY_LABEL[log.severity_code] || log.severity_code) : '—'} />
        <Row icon={<Bell size={14} />} label="Estado evento"
             value={log.event_status_name || log.event_status_code || '—'} />
        <Row icon={<Cpu size={14} />} label="Simulación"
             value={String(log.source).toLowerCase() === 'simulation' ? 'Sí (evento simulado)' : 'No (evento real)'} />
      </section>
    </div>
  );
}

export default LogRelatedInfo;
