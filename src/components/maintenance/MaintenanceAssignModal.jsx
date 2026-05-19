import { useState } from 'react';
import { X, UserPlus, AlertTriangle } from 'lucide-react';

function MaintenanceAssignModal({ report, catalogs, onClose, onSubmit }) {
  const users = catalogs?.users || [];
  const [form, setForm] = useState({
    assigned_to_user_id: report?.assigned_to_user_id || '',
    scheduled_for: '',
    note: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.assigned_to_user_id) { setError('El responsable es obligatorio.'); return; }
    try {
      setSubmitting(true);
      await onSubmit({
        assigned_to_user_id: Number(form.assigned_to_user_id),
        scheduled_for: form.scheduled_for || null,
        note: form.note.trim() || null
      });
    } catch (err) {
      setError(err.message || 'No se pudo asignar el responsable.');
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
            <h3>Asignar responsable</h3>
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
          <span>Responsable técnico *</span>
          <select value={form.assigned_to_user_id} onChange={(e) => update('assigned_to_user_id', e.target.value)}>
            <option value="">Selecciona…</option>
            {users.map((u) => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
          </select>
        </label>

        <label className="pole-form-field">
          <span>Fecha programada</span>
          <input type="date" value={form.scheduled_for} onChange={(e) => update('scheduled_for', e.target.value)} />
        </label>

        <label className="pole-form-field">
          <span>Nota de asignación</span>
          <textarea rows={3} value={form.note} onChange={(e) => update('note', e.target.value)}
            placeholder="Instrucciones para el técnico..." />
        </label>

        <div className="maintenance-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <UserPlus size={14} /> {submitting ? 'Asignando…' : 'Asignar'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MaintenanceAssignModal;
