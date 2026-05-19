import { useState } from 'react';
import { X, XCircle, AlertTriangle } from 'lucide-react';

const REASONS = [
  'Reporte duplicado',
  'Falla no encontrada',
  'Poste dado de baja',
  'Error de captura',
  'No aplica',
  'Otro'
];

function MaintenanceCancelModal({ report, onClose, onSubmit }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [detail, setDetail] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!confirm) { setError('Debes confirmar la cancelación.'); return; }
    const full = detail.trim() ? `${reason}: ${detail.trim()}` : reason;
    try {
      setSubmitting(true);
      await onSubmit({ reason: full });
    } catch (err) {
      setError(err.message || 'No se pudo cancelar el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="maintenance-modal-backdrop maintenance-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="maintenance-modal-card maintenance-modal-card-sm" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="maintenance-modal-head">
          <div>
            <h3>Cancelar reporte</h3>
            <p className="maintenance-modal-subtitle">
              Reporte #{report.maintenance_report_id} · El historial se conserva.
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {error && <div className="pole-form-errors"><p><AlertTriangle size={12} /> {error}</p></div>}

        <label className="pole-form-field">
          <span>Motivo de cancelación *</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>

        <label className="pole-form-field">
          <span>Detalle (opcional)</span>
          <textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)}
            placeholder="Explica el motivo..." />
        </label>

        <label className="pole-field pole-check">
          <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
          <span>Confirmo la cancelación de este reporte.</span>
        </label>

        <div className="maintenance-modal-actions">
          <button type="button" onClick={onClose}>Volver</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <XCircle size={14} /> {submitting ? 'Cancelando…' : 'Cancelar reporte'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MaintenanceCancelModal;
