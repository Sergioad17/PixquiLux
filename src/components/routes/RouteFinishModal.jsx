import { useState } from 'react';
import { X, CheckCircle2, AlertTriangle } from 'lucide-react';

function RouteFinishModal({ session, onClose, onConfirm }) {
  const [note, setNote] = useState('');
  const [notifyContact, setNotifyContact] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!session) return null;

  const handle = async () => {
    setError('');
    try {
      setSubmitting(true);
      await onConfirm({ note: note.trim() || null, notify_contact: notifyContact });
    } catch (e) {
      setError(e.message || 'No se pudo finalizar el trayecto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal route-modal">
        <div className="pole-modal-head">
          <div>
            <h3>¿Confirmas que llegaste seguro?</h3>
            <p className="pole-modal-subtitle">
              Sesión <strong>#{session.route_session_id}</strong> · Marcaremos el trayecto como finalizado y guardaremos el resumen.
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
            placeholder="Cualquier observación del trayecto."
          />
        </label>

        <label className="route-planner-toggle">
          <input type="checkbox" checked={notifyContact} onChange={(e) => setNotifyContact(e.target.checked)} />
          <span>Notificar llegada al contacto de confianza (simulado)</span>
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="button" className="primary-btn" onClick={handle} disabled={submitting}>
            <CheckCircle2 size={14} /> {submitting ? 'Finalizando…' : 'Confirmar llegada'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteFinishModal;
