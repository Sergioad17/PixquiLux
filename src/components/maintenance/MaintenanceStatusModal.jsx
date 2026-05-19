import { useEffect, useState } from 'react';
import { X, Check, AlertTriangle } from 'lucide-react';

const STATUSES = [
  ['in_review', 'En revisión'],
  ['assigned', 'Asignado'],
  ['in_progress', 'En proceso'],
  ['completed', 'Atendido'],
  ['closed', 'Cerrado']
];

const ACTIONS = [
  'Revisión visual',
  'Cambio de luminaria',
  'Revisión de sensor',
  'Limpieza de cámara',
  'Restablecimiento de comunicación',
  'Revisión de cableado',
  'Cambio de dispositivo',
  'Confirmación de falso reporte',
  'Mantenimiento preventivo'
];

function MaintenanceStatusModal({ report, presetStatus, onClose, onSubmit }) {
  const [form, setForm] = useState({
    status_code: presetStatus || 'in_progress',
    note: '',
    action_taken: ACTIONS[0],
    evidence: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (presetStatus) setForm((p) => ({ ...p, status_code: presetStatus }));
  }, [presetStatus]);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const needsNote = ['completed', 'closed'].includes(form.status_code);
  const needsAction = form.status_code === 'completed';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (needsNote && !form.note.trim()) {
      setError('Este cambio de estado requiere una nota obligatoria.');
      return;
    }
    if (needsAction && !form.action_taken) {
      setError('Para marcar atendido debes indicar la acción realizada.');
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit({
        status_code: form.status_code,
        note: form.note.trim(),
        action_taken: form.action_taken,
        evidence: form.evidence.trim() || undefined
      });
    } catch (err) {
      setError(err.message || 'No se pudo cambiar el estado.');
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
            <h3>Cambiar estado</h3>
            <p className="maintenance-modal-subtitle">
              Reporte #{report.maintenance_report_id} · {report.type_name}
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {error && <div className="pole-form-errors"><p><AlertTriangle size={12} /> {error}</p></div>}

        <label className="pole-form-field">
          <span>Nuevo estado</span>
          <select value={form.status_code} onChange={(e) => update('status_code', e.target.value)}>
            {STATUSES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
        </label>

        <label className="pole-form-field">
          <span>Acción realizada{needsAction && ' *'}</span>
          <select value={form.action_taken} onChange={(e) => update('action_taken', e.target.value)}>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>

        {needsNote && (
          <div className="pole-form-warning">
            <AlertTriangle size={14} />
            <span>Para atender o cerrar, la nota es obligatoria para trazabilidad.</span>
          </div>
        )}

        <label className="pole-form-field">
          <span>Nota{needsNote && ' *'}</span>
          <textarea rows={3} value={form.note} onChange={(e) => update('note', e.target.value)}
            placeholder="Detalle de lo realizado y observaciones..." />
        </label>

        <label className="pole-form-field">
          <span>Evidencia textual (opcional)</span>
          <textarea rows={2} value={form.evidence} onChange={(e) => update('evidence', e.target.value)}
            placeholder="Referencia a fotos, mediciones, números de serie..." />
        </label>

        <div className="maintenance-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <Check size={14} /> {submitting ? 'Guardando…' : 'Confirmar'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MaintenanceStatusModal;
