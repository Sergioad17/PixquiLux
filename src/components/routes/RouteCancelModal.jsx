import { useState } from 'react';
import { X, XCircle, AlertTriangle } from 'lucide-react';

const REASONS = [
  { code: 'no_longer_needed',   label: 'Ya no necesito la ruta' },
  { code: 'destination_changed', label: 'Cambié de destino' },
  { code: 'route_error',         label: 'Error en la ruta' },
  { code: 'other',               label: 'Otro' }
];

function RouteCancelModal({ session, onClose, onConfirm }) {
  const [reason, setReason] = useState(REASONS[0].code);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!session) return null;

  const handle = async () => {
    setError('');
    try {
      setSubmitting(true);
      await onConfirm({ reason, note: note.trim() || null });
    } catch (e) {
      setError(e.message || 'No se pudo cancelar el trayecto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-form-modal route-modal">
        <div className="pole-modal-head">
          <div>
            <h3>Cancelar trayecto</h3>
            <p className="pole-modal-subtitle">
              Sesión <strong>#{session.route_session_id}</strong> · Se conservará en el historial con su trazabilidad.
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
          <span>Motivo</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
          </select>
        </label>

        <label className="pole-form-field">
          <span>Detalle (opcional)</span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Volver</button>
          <button type="button" className="danger-btn" onClick={handle} disabled={submitting}>
            <XCircle size={14} /> {submitting ? 'Cancelando…' : 'Confirmar cancelación'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RouteCancelModal;
