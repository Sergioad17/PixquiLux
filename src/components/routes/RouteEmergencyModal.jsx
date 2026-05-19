import { useState } from 'react';
import { X, ShieldAlert, AlertTriangle } from 'lucide-react';

function RouteEmergencyModal({ session, onClose, onConfirm }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!session) return null;

  const handle = async () => {
    setError('');
    try {
      setSubmitting(true);
      await onConfirm({ reason: note.trim() || null });
    } catch (e) {
      setError(e.message || 'No se pudo activar la emergencia.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal route-modal route-emergency-modal">
        <div className="pole-modal-head">
          <div>
            <h3><ShieldAlert size={18} /> Activar emergencia</h3>
            <p className="pole-modal-subtitle">
              Sesión <strong>#{session.route_session_id}</strong> ·
              Esta acción registra una alerta crítica, sube la iluminación al 100% en postes cercanos
              y notifica al contacto de confianza simulado.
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

        <div className="route-emergency-actions-info">
          <h5>Acciones que se ejecutarán</h5>
          <ul>
            <li>Iluminación al 100% en el último poste seguro.</li>
            <li>Alerta crítica registrada en bitácora.</li>
            <li>Notificación simulada al contacto de confianza.</li>
            <li>Estado del trayecto cambia a "alerta".</li>
            <li>Trazabilidad completa en route_audit_logs.</li>
          </ul>
        </div>

        <label className="pole-form-field">
          <span>Motivo / nota (opcional)</span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="¿Qué está pasando? Cualquier detalle ayuda."
          />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="button" className="danger-btn" onClick={handle} disabled={submitting}>
            <ShieldAlert size={14} /> {submitting ? 'Activando…' : 'Activar emergencia'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteEmergencyModal;
