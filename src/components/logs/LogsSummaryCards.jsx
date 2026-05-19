import {
  Activity, Bell, Cpu, User, Wrench, Route, Stethoscope, ShieldAlert
} from 'lucide-react';

function LogsSummaryCards({ summary = {} }) {
  const items = [
    { tone: 'base',     icon: <Activity size={16} />,     title: 'Eventos hoy',           value: summary.events_today ?? 0 },
    { tone: 'critical', icon: <Bell size={16} />,         title: 'Alertas generadas',     value: summary.alerts_generated ?? 0 },
    { tone: 'base',     icon: <Cpu size={16} />,          title: 'Acciones automáticas',  value: summary.automatic_actions ?? 0 },
    { tone: 'ok',       icon: <User size={16} />,         title: 'Acciones de usuarios',  value: summary.user_actions ?? 0 },
    { tone: 'energy',   icon: <Wrench size={16} />,       title: 'Mantenimientos',        value: summary.maintenance_updated ?? 0 },
    { tone: 'base',     icon: <Route size={16} />,        title: 'Trayectos',             value: summary.routes_registered ?? 0 },
    { tone: 'warn',     icon: <Stethoscope size={16} />,  title: 'Diagnósticos',          value: summary.diagnostics_generated ?? 0 },
    { tone: 'critical', icon: <ShieldAlert size={16} />,  title: 'Eventos críticos',      value: summary.critical_events ?? 0 }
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

export default LogsSummaryCards;
