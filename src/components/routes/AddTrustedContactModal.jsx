import { useEffect, useState } from 'react';
import { X, UserPlus, AlertTriangle } from 'lucide-react';

function AddTrustedContactModal({ users = [], defaultUserId = '', onClose, onSubmit }) {
  const [form, setForm] = useState({
    user_id: defaultUserId || (users[0]?.user_id ?? ''),
    contact_name: '',
    relationship: '',
    phone: '',
    email: '',
    can_receive_route_alerts: true,
    can_receive_emergency_alerts: true
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm((p) => ({ ...p, user_id: defaultUserId || (users[0]?.user_id ?? '') }));
  }, [defaultUserId, users]);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.user_id) { setError('Selecciona el usuario dueño del contacto.'); return; }
    if (!form.contact_name.trim()) { setError('El nombre del contacto es obligatorio.'); return; }
    if (!form.phone.trim() && !form.email.trim()) {
      setError('Indica al menos un teléfono o un correo.'); return;
    }
    try {
      setSubmitting(true);
      await onSubmit({
        user_id: Number(form.user_id),
        contact_name: form.contact_name.trim(),
        relationship: form.relationship.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        can_receive_route_alerts: form.can_receive_route_alerts,
        can_receive_emergency_alerts: form.can_receive_emergency_alerts
      });
    } catch (err) {
      setError(err.message || 'No se pudo guardar el contacto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card pole-form-modal route-modal" onSubmit={handleSubmit}>
        <div className="pole-modal-head">
          <div>
            <h3><UserPlus size={18} /> Agregar contacto de confianza</h3>
            <p className="pole-modal-subtitle">
              Recibirá notificaciones simuladas durante los trayectos.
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

        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Usuario *</span>
            <select value={form.user_id} onChange={(e) => update('user_id', e.target.value)}>
              <option value="">Selecciona</option>
              {users.map((u) => (
                <option key={u.user_id} value={u.user_id}>{u.full_name}</option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Nombre del contacto *</span>
            <input
              value={form.contact_name}
              onChange={(e) => update('contact_name', e.target.value)}
              placeholder="Ej. María González"
            />
          </label>

          <label className="pole-form-field">
            <span>Relación</span>
            <input
              value={form.relationship}
              onChange={(e) => update('relationship', e.target.value)}
              placeholder="Ej. Familiar, amigo, tutor"
            />
          </label>

          <label className="pole-form-field">
            <span>Teléfono</span>
            <input
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="+52..."
            />
          </label>

          <label className="pole-form-field">
            <span>Correo</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="contacto@correo.com"
            />
          </label>
        </div>

        <div className="route-planner-options">
          <label className="route-planner-toggle">
            <input
              type="checkbox"
              checked={form.can_receive_route_alerts}
              onChange={(e) => update('can_receive_route_alerts', e.target.checked)}
            />
            <span>Recibe alertas de trayecto</span>
          </label>
          <label className="route-planner-toggle">
            <input
              type="checkbox"
              checked={form.can_receive_emergency_alerts}
              onChange={(e) => update('can_receive_emergency_alerts', e.target.checked)}
            />
            <span>Recibe alertas de emergencia</span>
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <UserPlus size={14} /> {submitting ? 'Guardando…' : 'Guardar contacto'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddTrustedContactModal;
