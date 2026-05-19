import { useState } from 'react';
import { Trash2, X, AlertTriangle } from 'lucide-react';

function PoleDeleteModal({ pole, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!pole) return null;

  const handleConfirm = async () => {
    if (!reason.trim()) return;
    try {
      setSubmitting(true);
      await onConfirm(reason.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card pole-delete-modal">
        <div className="pole-modal-head">
          <div>
            <h3>Dar de baja poste {pole.pole_code}</h3>
            <p className="pole-modal-subtitle">{pole.public_label || 'Sin etiqueta pública'}</p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <div className="pole-delete-warning">
          <AlertTriangle size={16} />
          <p>
            Esta acción no eliminará el historial del poste. El poste dejará de aparecer como activo,
            pero sus eventos, reportes y trazabilidad se conservarán.
          </p>
        </div>

        <label className="pole-form-field">
          <span>Motivo de baja *</span>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej. Poste retirado por obras, baja por sustitución..."
          />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button
            type="button"
            className="danger-btn"
            disabled={!reason.trim() || submitting}
            onClick={handleConfirm}
          >
            <Trash2 size={14} /> Confirmar baja lógica
          </button>
        </div>
      </div>
    </div>
  );
}

export default PoleDeleteModal;
