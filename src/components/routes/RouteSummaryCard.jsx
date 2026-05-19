import { Activity, Clock, MapPin, Cctv, Shield, Lamp, PlayCircle, RefreshCw, X } from 'lucide-react';
import RouteRiskBadge from './RouteRiskBadge';

function formatDuration(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  if (m < 1) return `${s}s`;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h}h ${m - h * 60}min`;
}

function formatDistance(m = 0) {
  const v = Number(m) || 0;
  if (v < 1000) return `${Math.round(v)} m`;
  return `${(v / 1000).toFixed(2)} km`;
}

function RouteSummaryCard({ result, busy, onStart, onRecalculate, onDiscard }) {
  if (!result) return null;
  const path = result.path_nodes || [];
  const origin = path[0];
  const destination = path[path.length - 1];

  return (
    <article className="dashboard-card route-summary">
      <header className="route-summary-head">
        <div>
          <h3>Ruta recomendada</h3>
          <p className="pole-soft">
            {origin?.node_name || '—'} → {destination?.node_name || '—'}
          </p>
        </div>
        <RouteRiskBadge risk={result.risk_label} score={result.safety_score} />
      </header>

      <div className="route-summary-stats">
        <Stat icon={<MapPin size={14} />} label="Distancia" value={formatDistance(result.total_distance_m)} />
        <Stat icon={<Clock size={14} />} label="Tiempo estimado" value={formatDuration(result.total_time_sec)} />
        <Stat icon={<Shield size={14} />} label="Safety score" value={`${result.safety_score}/100`} />
        <Stat icon={<Lamp size={14} />} label="Postes activos" value={result.active_poles_count} />
        <Stat icon={<Cctv size={14} />} label="Inteligentes" value={result.smart_poles_count} />
        <Stat icon={<Activity size={14} />} label="Zonas evitadas" value={(result.avoided_zones || []).length} />
      </div>

      <div className="route-summary-reason">
        <strong>Motivo:</strong> {result.recommendation_reason}
      </div>

      {result.avoided_zones?.length > 0 && (
        <div className="route-summary-avoided">
          <strong>Zonas evitadas:</strong> {result.avoided_zones.map((z) => z.zone_name).join(', ')}
        </div>
      )}

      <div className="modal-actions route-summary-actions">
        <button type="button" onClick={onDiscard}>
          <X size={14} /> Descartar
        </button>
        <button type="button" onClick={onRecalculate} disabled={busy}>
          <RefreshCw size={14} className={busy ? 'spin' : ''} /> Recalcular
        </button>
        <button type="button" className="primary-btn" onClick={onStart} disabled={busy}>
          <PlayCircle size={14} /> Iniciar trayecto
        </button>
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

export default RouteSummaryCard;
