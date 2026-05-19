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

const FALLBACK_STATUSES = [
  { status_code: 'pending',   status_name: 'Pendiente' },
  { status_code: 'in_review', status_name: 'En revisión' },
  { status_code: 'assigned',  status_name: 'Asignado' }
];

const PRIORITIES = [
  { value: 1, label: '1 - Crítica' },
  { value: 2, label: '2 - Alta' },
  { value: 3, label: '3 - Media' },
  { value: 4, label: '4 - Baja' },
  { value: 5, label: '5 - Informativa' }
];

function PoleMaintenanceModal({ pole, catalogs, onClose, onSubmit }) {
  const types = catalogs?.maintenance_report_types?.length ? catalogs.maintenance_report_types : FALLBACK_TYPES;
  const statuses = catalogs?.maintenance_statuses?.length
    ? catalogs.maintenance_statuses.filter((s) => ['pending','in_review','assigned'].includes(s.status_code))
    : FALLBACK_STATUSES;

  const [form, setForm] = useState({
    report_type_code: types[0]?.type_code || 'other',
    title: '',
    description: '',
    priority: 3,
    maintenance_status_code: 'pending'
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm({
      report_type_code: types[0]?.type_code || 'other',
      title: '',
      description: '',
      priority: 3,
      maintenance_status_code: 'pending'
    });
    setError('');
  }, [pole?.pole_id, catalogs?.maintenance_report_types]);

  if (!pole) return null;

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
    <div className="modal-backdrop">
      <form className="modal-card pole-form-modal" onSubmit={handleSubmit}>
        <div className="pole-modal-head">
          <div>
            <h3>Reportar mantenimiento</h3>
            <p className="pole-modal-subtitle">
              Poste <strong>{pole.pole_code}</strong> · {pole.public_label || 'sin etiqueta'}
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
            <span>Tipo de reporte</span>
            <select value={form.report_type_code} onChange={(e) => update('report_type_code', e.target.value)}>
              {types.map((t) => (
                <option key={t.type_code} value={t.type_code}>{t.type_name}</option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Estado inicial</span>
            <select value={form.maintenance_status_code} onChange={(e) => update('maintenance_status_code', e.target.value)}>
              {statuses.map((s) => (
                <option key={s.status_code} value={s.status_code}>{s.status_name}</option>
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
          <input
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Ej. Sustituir luminaria LED"
          />
        </label>

        <label className="pole-form-field">
          <span>Descripción</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Diagnóstico, observaciones, fotos pendientes..."
          />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting || !form.title.trim()}>
            <Wrench size={14} /> {submitting ? 'Creando…' : 'Crear reporte'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PoleMaintenanceModal;
