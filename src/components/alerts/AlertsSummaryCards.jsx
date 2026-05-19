import { Bell, ShieldAlert, Eye, CheckCircle2, Lamp, Cctv, Route, Wrench } from 'lucide-react';

function AlertsSummaryCards({ summary = {} }) {
  const items = [
    { tone: 'critical', icon: <Bell size={16} />,        title: 'Alertas activas',  value: summary.active ?? 0 },
    { tone: 'critical', icon: <ShieldAlert size={16} />, title: 'Críticas',         value: summary.critical ?? 0 },
    { tone: 'warn',     icon: <Eye size={16} />,         title: 'En revisión',      value: summary.in_review ?? 0 },
    { tone: 'ok',       icon: <CheckCircle2 size={16} />,title: 'Resueltas hoy',    value: summary.resolved_today ?? 0 },
    { tone: 'base',     icon: <Lamp size={16} />,        title: 'Alumbrado',        value: summary.alumbrado ?? 0 },
    { tone: 'base',     icon: <Cctv size={16} />,        title: 'Seguridad',        value: summary.seguridad ?? 0 },
    { tone: 'base',     icon: <Route size={16} />,       title: 'Ruta',             value: summary.ruta ?? 0 },
    { tone: 'energy',   icon: <Wrench size={16} />,      title: 'Mantenimiento',    value: summary.mantenimiento ?? 0 }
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

export default AlertsSummaryCards;

