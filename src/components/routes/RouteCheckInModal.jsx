import { useState } from 'react';
import { X, CheckCircle2, ShieldAlert, RefreshCw, XCircle, AlertTriangle } from 'lucide-react';

function RouteCheckInModal({ session, reason = 'check_in', onClose, onRespond }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!session) return null;

  const handle = async (response) => {
    setError('');
    try {
      setSubmitting(true);
      await onRespond({ response, note: note.trim() || null });
    } catch (e) {
      setError(e.message || 'No se pudo registrar la respuesta.');
    } finally {
      setSubmitting(false);
    }
  };

  const titleByReason = {
    check_in: '¿Todo bien?',
    delay: 'Tu trayecto está tardando más de lo esperado',
    nearby_alert: 'Detectamos una alerta cercana',
    no_response: 'Por favor confirma tu estado'
  };

  const descByReason = {
    check_in: 'Confirma cómo va tu trayecto. Si no respondes, registraremos una alerta.',
    delay: 'Detectamos que tu trayecto está tardando más de lo esperado. ¿Todo bien?',
    nearby_alert: 'Hay una alerta cercana a tu ruta. ¿Quieres recalcular?',
    no_response: 'No detectamos respuesta. Confirma para continuar.'
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal route-modal">
        <div className="pole-modal-head">
          <div>
            <h3>{titleByReason[reason] || titleByReason.check_in}</h3>
            <p className="pole-modal-subtitle">
              Sesión <strong>#{session.route_session_id}</strong> · {descByReason[reason]}
            </p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="pole-form-errors">
            <p><AlertTriangle size={12} /> {error}</p>
          </div>
        )}

        <label className="pole-form-field">
          <span>Nota (opcional)</span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Cuéntanos detalles relevantes para la bitácora."
          />
        </label>

        <div className="route-checkin-grid">
          <button type="button" className="route-checkin-btn route-checkin-ok" disabled={submitting} onClick={() => handle('ok')}>
            <CheckCircle2 size={16} /> Sí, estoy bien
          </button>
          <button type="button" className="route-checkin-btn route-checkin-danger" disabled={submitting} onClick={() => handle('need_help')}>
            <ShieldAlert size={16} /> Necesito ayuda
          </button>
          <button type="button" className="route-checkin-btn route-checkin-warn" disabled={submitting} onClick={() => handle('route_changed')}>
            <RefreshCw size={16} /> Cambié de ruta
          </button>
          <button type="button" className="route-checkin-btn" disabled={submitting} onClick={() => handle('cancel')}>
            <XCircle size={16} /> Cancelar trayecto
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteCheckInModal;
