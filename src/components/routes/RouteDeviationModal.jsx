import { X, AlertTriangle, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';

function RouteDeviationModal({ session, deviation, onClose, onRecalculate, onNeedHelp, onConfirmOk }) {
  if (!session || !deviation) return null;

  const lastSafe = deviation.last_safe || null;
  const nearestSafe = deviation.nearest_safe || lastSafe;

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal route-modal">
        <div className="pole-modal-head">
          <div>
            <h3>Estás saliendo del trayecto seguro</h3>
            <p className="pole-modal-subtitle">
              Sesión <strong>#{session.route_session_id}</strong> ·
              {deviation.is_outside_monitored
                ? ' Esta zona está fuera del área monitoreada por PixquiLux.'
                : ' Detectamos que te alejaste de la ruta recomendada.'}
            </p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <div className="pole-form-warning">
          <AlertTriangle size={14} />
          <span>Distancia aproximada fuera de ruta: <strong>{Math.round(deviation.distance_from_route_m || 0)} m</strong></span>
        </div>

        <div className="route-deviation-info">
          <div>
            <small>Último poste seguro</small>
            <strong>{lastSafe?.node_name || '—'}</strong>
          </div>
          <div>
            <small>Poste seguro más cercano</small>
            <strong>{nearestSafe?.node_name || '—'}</strong>
          </div>
          <div>
            <small>Recomendación</small>
            <strong>Regresa al último punto seguro o recalcula la ruta.</strong>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onConfirmOk}>
            <CheckCircle2 size={14} /> Estoy bien
          </button>
          <button type="button" onClick={onRecalculate}>
            <RefreshCw size={14} /> Recalcular ruta
          </button>
          <button type="button" className="danger-btn" onClick={onNeedHelp}>
            <ShieldAlert size={14} /> Pedir ayuda
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteDeviationModal;
