import { Sun, Activity, ClipboardList, CheckCircle2, XCircle, PowerOff } from 'lucide-react';

function AlertQuickActions({ alert, onLighting, onStatus, onMaintenance }) {
  if (!alert) return null;
  const hasPole = !!alert.pole_id;

  return (
    <div className="pole-quick-stack">
      <div className="pole-quick-group">
        <h5>Atender alerta</h5>
        <div className="pole-quick-actions">
          {alert.status_code === 'open' && (
            <button type="button" className="pole-quick-btn" onClick={() => onStatus('acknowledged')}>
              <ClipboardList size={14} /> Reconocer
            </button>
          )}
          {alert.status_code !== 'in_review' && alert.status_code !== 'resolved' && (
            <button type="button" className="pole-quick-btn" onClick={() => onStatus('in_review')}>
              <ClipboardList size={14} /> Marcar en revisión
            </button>
          )}
          {alert.status_code !== 'resolved' && (
            <button type="button" className="pole-quick-btn pole-quick-ok" onClick={() => onStatus('resolved')}>
              <CheckCircle2 size={14} /> Resolver
            </button>
          )}
          {alert.status_code !== 'false_positive' && (
            <button type="button" className="pole-quick-btn pole-quick-danger" onClick={() => onStatus('false_positive')}>
              <XCircle size={14} /> Falso positivo
            </button>
          )}
          <button type="button" className="pole-quick-btn pole-quick-warn" onClick={onMaintenance}>
            <Activity size={14} /> Crear mantenimiento
          </button>
        </div>
      </div>

      {hasPole && (
        <div className="pole-quick-group">
          <h5>Iluminación del poste</h5>
          <div className="pole-quick-actions">
            <button type="button" className="pole-quick-btn pole-quick-primary" onClick={() => onLighting(100)}>
              <Sun size={14} /> Encender 100%
            </button>
            <button type="button" className="pole-quick-btn" onClick={() => onLighting(70)}>
              <Sun size={14} /> 70%
            </button>
            <button type="button" className="pole-quick-btn" onClick={() => onLighting(30)}>
              <Activity size={14} /> Modo ahorro 30%
            </button>
            <button type="button" className="pole-quick-btn pole-quick-danger" onClick={() => onLighting(0)}>
              <PowerOff size={14} /> Apagar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AlertQuickActions;
