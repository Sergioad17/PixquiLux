import { AlertTriangle } from 'lucide-react';

function RouteWarnings({ warnings = [], fullyMonitored = true }) {
  if (!warnings.length && fullyMonitored) return null;

  return (
    <div className="route-warnings">
      {!fullyMonitored && (
        <div className="route-warning-item route-warning-neutral">
          <AlertTriangle size={14} />
          <span>La ruta incluye tramos sin cobertura monitoreada.</span>
        </div>
      )}
      {warnings.map((w, idx) => (
        <div key={`${w.node_id}-${idx}`} className="route-warning-item route-warning-warn">
          <AlertTriangle size={14} />
          <span>
            <strong>{w.node_name}:</strong> {w.reasons.join(' · ')}
          </span>
        </div>
      ))}
    </div>
  );
}

export default RouteWarnings;
