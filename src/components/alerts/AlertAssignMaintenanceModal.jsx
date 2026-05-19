import { useEffect, useState } from 'react';
import { X, Wrench, AlertTriangle } from 'lucide-react';

const FALLBACK_TYPES = [
  { type_code: 'lamp_off',          type_name: 'Poste apagado' },
  { type_code: 'low_light',         type_name: 'Baja iluminación' },
  { type_code: 'flickering',        type_name: 'Luminaria parpadeando' },
  { type_code: 'power_anomaly',     type_name: 'Consumo anormal' },
  { type_code: 'camera_obstructed', type_name: 'Cámara obstruida' },
  { type_code: 'device_failure',    type_name: 'Falla de dispositivo' },
  { type_code: 'vandalism',         type_name: 'Vandalismo' },
  { type_code: 'other',             type_name: 'Otro' }
];

const PRIORITIES = [
  { value: 1, label: '1 - Crítica' },
  { value: 2, label: '2 - Alta' },
  { value: 3, label: '3 - Media' },
  { value: 4, label: '4 - Baja' },
  { value: 5, label: '5 - Informativa' }
];

function AlertAssignMaintenanceModal({ alert, catalogs, onClose, onSubmit }) {
  const types = catalogs?.maintenance_report_types?.length ? catalogs.maintenance_report_types : FALLBACK_TYPES;

  const [form, setForm] = useState({
    maintenance_report_type_code: types[0]?.type_code || 'lamp_off',
    title: '',
    description: '',
    priority: 2
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!alert) return;
    setForm({
      maintenance_report_type_code: types[0]?.type_code || 'lamp_off',
      title: `Mantenimiento por alerta #${alert.event_id}`,
      description: alert.title ? `Origen: ${alert.title}` : '',
      priority: alert.severity_code === 'critical' ? 1 : alert.severity_code === 'high' ? 2 : 3
    });
    setError('');
  }, [alert?.event_id, catalogs?.maintenance_report_types]);

  if (!alert) return null;

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('El título del reporte es obligatorio.');
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: Number(form.priority)
      });
    } catch (err) {
      setError(err.message || 'No se pudo crear el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="alerts-modal-backdrop alerts-modal-backdrop-secondary"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <form className="alerts-modal-card alerts-modal-card-md" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="alerts-modal-head">
          <div>
            <h3>Crear mantenimiento desde alerta</h3>
            <p className="alerts-modal-subtitle">
              Alerta <strong>#{alert.event_id}</strong> · {alert.event_name}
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

        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Tipo de falla</span>
            <select
              value={form.maintenance_report_type_code}
              onChange={(e) => update('maintenance_report_type_code', e.target.value)}
            >
              {types.map((t) => (
                <option key={t.type_code} value={t.type_code}>{t.type_name}</option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Prioridad</span>
            <select value={form.priority} onChange={(e) => update('priority', Number(e.target.value))}>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="pole-form-field">
          <span>Título *</span>
          <input value={form.title} onChange={(e) => update('title', e.target.value)} />
        </label>

        <label className="pole-form-field">
          <span>Descripción</span>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Diagnóstico esperado, observaciones, ubicación..."
          />
        </label>

        <div className="alerts-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting || !form.title.trim()}>
            <Wrench size={14} /> {submitting ? 'Creando…' : 'Crear mantenimiento'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AlertAssignMaintenanceModal;

