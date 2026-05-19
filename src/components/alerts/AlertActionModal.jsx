import { useEffect, useState } from 'react';
import { X, Check, AlertTriangle } from 'lucide-react';

const STATUS_LABEL = {
  acknowledged: 'Reconocer alerta',
  in_review: 'Marcar en revisión',
  resolved: 'Resolver alerta',
  false_positive: 'Marcar como falso positivo',
  open: 'Reabrir alerta'
};

const ACTION_OPTIONS = [
  'Se revisó en sistema',
  'Se envió cuadrilla de mantenimiento',
  'Se activó iluminación al 100%',
  'Se notificó a seguridad pública',
  'Se contactó al usuario',
  'Se confirmó como falso positivo',
  'Se resolvió la falla en sitio',
  'Se requiere seguimiento adicional'
];

function AlertActionModal({ item, onClose, onSubmit }) {
  const [note, setNote] = useState('');
  const [actionTaken, setActionTaken] = useState(ACTION_OPTIONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setNote('');
    setActionTaken(ACTION_OPTIONS[0]);
    setError('');
  }, [item?.row?.event_id, item?.status_code]);

  if (!item) return null;

  const { row, status_code } = item;
  const needsNote = ['resolved', 'false_positive'].includes(status_code) || row.severity_code === 'critical';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (needsNote && !note.trim()) {
      setError('Esta acción requiere una nota explicativa.');
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit({ note: note.trim(), action_taken: actionTaken });
    } catch (err) {
      setError(err.message || 'No se pudo cambiar el estado.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="alerts-modal-backdrop alerts-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <form className="alerts-modal-card alerts-modal-card-sm" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="alerts-modal-head">
          <div>
            <h3>{STATUS_LABEL[status_code] || 'Cambiar estado'}</h3>
            <p className="alerts-modal-subtitle">
              Alerta <strong>#{row.event_id}</strong> · {row.event_name}
            </p>
          </div>
          <button type="button" className="alerts-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="pole-form-errors">
            <p><AlertTriangle size={12} /> {error}</p>
          </div>
        )}

        {needsNote && (
          <div className="pole-form-warning">
            <AlertTriangle size={14} />
            <span>Las alertas críticas o con cierre requieren una nota explicativa para trazabilidad.</span>
          </div>
        )}

        <label className="pole-form-field">
          <span>Acción tomada</span>
          <select value={actionTaken} onChange={(e) => setActionTaken(e.target.value)}>
            {ACTION_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </label>

        <label className="pole-form-field">
          <span>Nota {needsNote && '*'}</span>
          <textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Detalle lo realizado y observaciones..."
          />
        </label>

        <div className="alerts-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <Check size={14} /> {submitting ? 'Guardando…' : 'Confirmar'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AlertActionModal;

