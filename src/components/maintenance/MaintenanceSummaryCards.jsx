import {
  ClipboardList, Eye, Loader, CheckCircle2,
  ShieldAlert, Lamp, Cctv, Bell, Stethoscope
} from 'lucide-react';

function MaintenanceSummaryCards({ summary = {} }) {
  const items = [
    { tone: 'warn',     icon: <ClipboardList size={16} />, title: 'Pendientes',            value: summary.pending ?? 0 },
    { tone: 'base',     icon: <Eye size={16} />,           title: 'En revisión',           value: summary.in_review ?? 0 },
    { tone: 'base',     icon: <Loader size={16} />,        title: 'En proceso',            value: summary.in_progress ?? 0 },
    { tone: 'ok',       icon: <CheckCircle2 size={16} />,  title: 'Atendidos hoy',         value: summary.completed_today ?? 0 },
    { tone: 'critical', icon: <ShieldAlert size={16} />,   title: 'Críticos',              value: summary.critical ?? 0 },
    { tone: 'base',     icon: <Lamp size={16} />,          title: 'Postes en mantenim.',   value: summary.poles_in_maintenance ?? 0 },
    { tone: 'base',     icon: <Cctv size={16} />,          title: 'Cámaras/sensores',      value: summary.camera_sensor_failures ?? 0 },
    { tone: 'critical', icon: <Bell size={16} />,          title: 'Desde alertas',         value: summary.from_alerts ?? 0 },
    { tone: 'energy',   icon: <Stethoscope size={16} />,   title: 'Desde diagnóstico',     value: summary.from_diagnostics ?? 0 }
  ];

  return (
    <section className="kpi-grid map-kpi-grid">
      {items.map((it) => (
        <article key={it.title} className={`kpi-card kpi-card-pro tone-${it.tone} kpi-card-compact`}>
          <div className="kpi-card-head">
            <span className={`kpi-icon kpi-icon-${it.tone}`}>{it.icon}</span>
          </div>
          <p className="kpi-title">{it.title}</p>
          <h3 className="kpi-value">{it.value}</h3>
        </article>
      ))}
    </section>
  );
}

export default MaintenanceSummaryCards;
