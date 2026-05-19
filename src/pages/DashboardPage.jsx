import { useEffect, useMemo, useState } from 'react';
import {
  Lamp,
  CheckCircle2,
  AlertTriangle,
  MapPinned,
  Route,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import RecentAlerts from '../components/dashboard/RecentAlerts';
import CriticalZones from '../components/dashboard/CriticalZones';
import DiagnosticsSummary from '../components/dashboard/DiagnosticsSummary';
import MiniPoleMap from '../components/map/MiniPoleMap';
import { api } from '../services/api';
import { diagnosticsApi } from '../services/diagnosticsApi';

function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({ poles: [], zones: [], alerts: [], diagnostics: [], routes: { active: 0 } });
  const [diagnosticSummary, setDiagnosticSummary] = useState({ critical: 0, high: 0 });

  const loadInicio = async () => {
    try {
      setLoading(true);
      setError('');
      const payload = await api.getInicio();
      setData(payload);
      try {
        const summary = await diagnosticsApi.summary(1);
        setDiagnosticSummary(summary);
      } catch (_error) {
        setDiagnosticSummary({ critical: 0, high: 0 });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInicio();
  }, []);

  const now = new Date().toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const counters = useMemo(() => {
    const totalPoles = data.poles.length;
    const activePoles = data.poles.filter((pole) => pole.status === 'active').length;
    const failedPoles = data.poles.filter((pole) => pole.status === 'failure' || pole.status === 'alert').length;
    const monitoredZones = data.zones.filter((zone) => zone.monitored).length;
    const totalZones = data.zones.length;
    const activeSafeRoutes = data.routes.active || 0;
    const activeAlerts = data.alerts.filter(
      (alert) => alert.status === 'Abierta' || alert.status === 'En revisión'
    ).length;
    const criticalAlerts = data.alerts.filter((alert) => alert.risk === 'Crítico').length + Number(diagnosticSummary.critical || 0);
    const uptime = totalPoles ? Math.round((activePoles / totalPoles) * 1000) / 10 : 0;

    return {
      totalPoles,
      activePoles,
      failedPoles,
      monitoredZones,
      totalZones,
      activeSafeRoutes,
      activeAlerts,
      criticalAlerts,
      uptime
    };
  }, [data, diagnosticSummary]);

  const criticalZones = useMemo(() => {
    const byZone = new Map();

    data.zones.forEach((zone) => {
      const zoneAlerts = data.alerts.filter((alert) => alert.zone === zone.name);
      const zonePoles = data.poles.filter((pole) => pole.zoneName === zone.name);
      const failedPoles = zonePoles.filter(
        (pole) => pole.status === 'failure' || pole.status === 'alert' || pole.status === 'offline'
      ).length;
      const lowLightPoles = zonePoles.filter((pole) => pole.status === 'low_light').length;

      let lighting = 'alta';
      if (!zone.monitored) lighting = 'sin_monitoreo';
      else if (failedPoles > 0) lighting = 'baja';
      else if (lowLightPoles > 0) lighting = 'media';

      const recommendation = !zone.monitored
        ? 'Zona fuera de cobertura. Se recomienda evitar trayectos nocturnos y ampliar infraestructura.'
        : failedPoles > 0
        ? `Revisar ${failedPoles} poste(s) con falla y priorizar mantenimiento preventivo.`
        : lowLightPoles > 0
        ? 'Ajustar intensidad de luminarias y validar sensores de movimiento.'
        : 'Mantener configuración actual y monitoreo continuo.';

      byZone.set(zone.id, {
        ...zone,
        alerts: zoneAlerts.length,
        failedPoles,
        lighting,
        recommendation
      });
    });

    return Array.from(byZone.values())
      .filter((zone) => zone.alerts > 0 || zone.failedPoles > 0 || !zone.monitored)
      .sort((a, b) => (b.alerts + b.failedPoles) - (a.alerts + a.failedPoles))
      .slice(0, 4);
  }, [data]);

  const systemStatus =
    counters.criticalAlerts > 0
      ? { tone: 'critical', label: 'Atención requerida' }
      : counters.activeAlerts > 0
      ? { tone: 'warn', label: 'Operación con alertas' }
      : { tone: 'ok', label: 'Operación normal' };

  if (loading) return <section className="dashboard-card"><p>Cargando inicio...</p></section>;
  if (error) {
    return (
      <section className="dashboard-card">
        <p>Error al cargar Inicio: {error}</p>
        <button type="button" className="map-action-chip" onClick={loadInicio}>Reintentar</button>
      </section>
    );
  }

  return (
    <section className="dashboard-page">
      <header className="dashboard-hero">
        <div className="hero-text">
          <span className={`hero-eyebrow eyebrow-${systemStatus.tone}`}>
            <span className="live-dot" />
            {systemStatus.label} · Centro de control
          </span>
          <h2 className="hero-title">Bienvenido a PixquiLux</h2>
          <p className="hero-subtitle">
            Resumen general del alumbrado público y seguridad preventiva.
          </p>
        </div>

        <div className="hero-meta">
          <div className="hero-meta-item">
            <p className="hero-meta-label">Última actualización</p>
            <p className="hero-meta-value">{now}</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Disponibilidad</p>
            <p className="hero-meta-value hero-meta-strong">{counters.uptime}%</p>
          </div>
          <div className="hero-meta-divider" />
          <div className="hero-meta-item">
            <p className="hero-meta-label">Alertas activas</p>
            <p className="hero-meta-value">
              <span className={`hero-pill hero-pill-${systemStatus.tone}`}>
                {counters.activeAlerts}
              </span>
            </p>
          </div>
        </div>
      </header>

      <section className="kpi-grid">
        <KpiCard tone="base" icon={<Lamp size={18} />} title="Total de postes" value={counters.totalPoles} subtitle={`${counters.activePoles}/${counters.totalPoles} en línea`} progress={(counters.activePoles / Math.max(1, counters.totalPoles)) * 100} />
        <KpiCard tone="ok" icon={<CheckCircle2 size={18} />} title="Postes activos" value={counters.activePoles} subtitle={`${counters.uptime}% de la red operativa`} trend={{ direction: 'up', label: 'Estable' }} />
        <KpiCard tone="critical" icon={<AlertTriangle size={18} />} title="Alertas activas" value={counters.activeAlerts} subtitle={`${counters.criticalAlerts} crítica${counters.criticalAlerts === 1 ? '' : 's'}`} trend={{ direction: counters.criticalAlerts > 0 ? 'up' : 'down', label: counters.criticalAlerts > 0 ? 'Riesgo' : 'Sin riesgo' }} link={{ to: '/alertas', label: 'Ver alertas' }} />
        <KpiCard tone="warn" icon={<MapPinned size={18} />} title="Zonas monitoreadas" value={`${counters.monitoredZones}/${counters.totalZones}`} subtitle="Cobertura de monitoreo" progress={(counters.monitoredZones / Math.max(1, counters.totalZones)) * 100} />
        <KpiCard tone="energy" icon={<Route size={18} />} title="Trayectos seguros" value={counters.activeSafeRoutes} subtitle="En uso ahora" link={{ to: '/mapa-alumbrado', label: 'Ver trayectos' }} />
      </section>

      <section className="two-col-grid">
        <RecentAlerts alerts={data.alerts.slice(0, 6)} />
        <MiniPoleMap poles={data.poles} zones={data.zones} />
      </section>

      <section className="two-col-grid">
        <CriticalZones zones={criticalZones} />
        <DiagnosticsSummary diagnostics={data.diagnostics.slice(0, 4)} />
      </section>
    </section>
  );
}

function KpiCard({ tone = 'base', icon, title, value, subtitle, progress, trend, link }) {
  return (
    <article className={`kpi-card kpi-card-pro tone-${tone}`}>
      <div className="kpi-card-head">
        <span className={`kpi-icon kpi-icon-${tone}`}>{icon}</span>
        {trend && (
          <span className={`kpi-trend kpi-trend-${trend.direction}`}>
            <Activity size={12} />
            {trend.label}
          </span>
        )}
      </div>
      <p className="kpi-title">{title}</p>
      <h3 className="kpi-value">{value}</h3>
      {subtitle && <p className="kpi-subtitle">{subtitle}</p>}
      {typeof progress === 'number' && (
        <div className="kpi-progress">
          <div className={`kpi-progress-bar kpi-progress-${tone}`} style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}
      {link && (
        <Link to={link.to} className="kpi-link">
          {link.label}
          <ArrowUpRight size={13} />
        </Link>
      )}
    </article>
  );
}

export default DashboardPage;
