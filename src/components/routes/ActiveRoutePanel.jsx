import { useEffect, useMemo, useState } from 'react';
import {
  PlayCircle, ShieldCheck, ShieldAlert, MapPin,
  Clock, CheckCircle2, X, Activity, AlertTriangle, Footprints, Navigation, Cctv
} from 'lucide-react';
import RouteStatusBadge from './RouteStatusBadge';
import RouteRiskBadge from './RouteRiskBadge';

function formatDuration(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  if (m < 1) return `${s}s`;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h}h ${m - h * 60}min`;
}

function ActiveRoutePanel({ session, onCheckInOk, onNeedHelp, onFinish, onCancel, onSimulate }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!session?.started_at) return;
    const tick = () => {
      const sec = Math.max(0, Math.round((Date.now() - new Date(session.started_at).getTime()) / 1000));
      setElapsed(sec);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session?.started_at]);

  const steps = session?.steps || [];
  const reachedIds = useMemo(
    () => new Set(steps.filter((s) => s.reached_at).map((s) => s.route_node_id)),
    [steps]
  );
  const lastReachedIndex = steps.reduce((acc, s, idx) => s.reached_at ? idx : acc, -1);
  const lastSafe = lastReachedIndex >= 0 ? steps[lastReachedIndex] : steps[0];
  const next = lastReachedIndex >= 0 && lastReachedIndex + 1 < steps.length
    ? steps[lastReachedIndex + 1]
    : steps[1] || null;

  const progress = steps.length > 1
    ? Math.round(((lastReachedIndex + 1) / steps.length) * 100)
    : 0;

  const estimated = Number(session?.estimated_time_sec || 0);
  const delayed = estimated > 0 && elapsed > Math.max(estimated * 1.3, estimated + 180);

  return (
    <article className="dashboard-card active-route-panel">
      <header className="active-route-head">
        <div>
          <h3>
            <PlayCircle size={18} /> Trayecto activo
          </h3>
          <p className="pole-soft">
            Sesión #{session.route_session_id} · {session.origin_name} → {session.destination_name}
          </p>
        </div>
        <div className="active-route-badges">
          <RouteStatusBadge code={session.status_code} name={session.status_name} />
          <RouteRiskBadge
            risk={session.safety_score >= 80 ? 'bajo'
                  : session.safety_score >= 60 ? 'medio'
                  : session.safety_score >= 40 ? 'alto' : 'critico'}
            score={Number(session.safety_score)}
          />
          {delayed && <span className="pole-badge pole-badge-warn">Retrasado</span>}
        </div>
      </header>

      <div className="active-route-stats">
        <Stat icon={<Clock size={14} />} label="Tiempo estimado" value={formatDuration(estimated)} />
        <Stat icon={<Activity size={14} />} label="Tiempo transcurrido" value={formatDuration(elapsed)} />
        <Stat icon={<MapPin size={14} />} label="Distancia" value={`${Math.round(session.estimated_distance_m)} m`} />
        <Stat icon={<ShieldCheck size={14} />} label="Safety score" value={`${session.safety_score}/100`} />
      </div>

      <div className="active-route-progress">
        <div className="active-route-progress-head">
          <span>Progreso</span>
          <strong>{progress}%</strong>
        </div>
        <div className="kpi-progress">
          <div className="kpi-progress-bar kpi-progress-ok" style={{ width: `${progress}%` }} />
        </div>
        <div className="active-route-progress-meta">
          <span><ShieldCheck size={12} /> Último seguro: <strong>{lastSafe?.node_name || '—'}</strong></span>
          <span><Navigation size={12} /> Próximo: <strong>{next?.node_name || 'Destino'}</strong></span>
        </div>
      </div>

      <div className="active-route-actions">
        <button type="button" className="primary-btn" onClick={onCheckInOk}>
          <CheckCircle2 size={14} /> Estoy bien
        </button>
        <button type="button" className="danger-btn" onClick={onNeedHelp}>
          <ShieldAlert size={14} /> Necesito ayuda
        </button>
        <button type="button" className="pole-quick-btn pole-quick-ok" onClick={onFinish}>
          <Cctv size={14} /> Ya llegué
        </button>
        <button type="button" onClick={onCancel}>
          <X size={14} /> Cancelar
        </button>
      </div>

      <div className="active-route-sim">
        <h5>Simulaciones de avance</h5>
        <div className="pole-quick-actions">
          <button type="button" className="pole-quick-btn" onClick={() => onSimulate('advance')}>
            <Footprints size={14} /> Simular avance
          </button>
          <button type="button" className="pole-quick-btn pole-quick-warn" onClick={() => onSimulate('deviation')}>
            <AlertTriangle size={14} /> Simular salida de ruta
          </button>
          <button type="button" className="pole-quick-btn" onClick={() => onSimulate('delay')}>
            <Clock size={14} /> Simular retraso
          </button>
          <button type="button" className="pole-quick-btn pole-quick-danger" onClick={() => onSimulate('unmonitored')}>
            <ShieldAlert size={14} /> Entrar a zona oscura
          </button>
          <button type="button" className="pole-quick-btn pole-quick-warn" onClick={() => onSimulate('nearby_alert')}>
            <AlertTriangle size={14} /> Alerta cercana
          </button>
        </div>
      </div>
    </article>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="route-summary-stat">
      <span className="route-summary-stat-label">{icon}{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default ActiveRoutePanel;
