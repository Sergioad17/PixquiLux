import { useEffect, useMemo, useState } from 'react';
import { X, BellPlus, AlertTriangle } from 'lucide-react';

const SEVERITIES = [
  { code: 'info',     label: 'Informativo' },
  { code: 'low',      label: 'Bajo' },
  { code: 'medium',   label: 'Medio' },
  { code: 'high',     label: 'Alto' },
  { code: 'critical', label: 'Crítico' }
];

const CATEGORY_LABEL = {
  alumbrado: 'Alumbrado',
  seguridad: 'Seguridad',
  ruta: 'Ruta',
  energia: 'Energía',
  mantenimiento: 'Mantenimiento',
  sistema: 'Sistema'
};

function AlertSimulateModal({ catalogs, onClose, onSubmit }) {
  const eventTypes = catalogs?.event_types || [];
  const organizations = catalogs?.organizations || [];
  const zones = catalogs?.zones || [];
  const poles = catalogs?.poles || [];

  const [form, setForm] = useState({
    organization_id: organizations[0]?.organization_id || '',
    event_code: eventTypes[0]?.event_code || 'help_button_pressed',
    severity_code: 'high',
    pole_id: '',
    zone_id: '',
    description: '',
    risk_score: 70,
    confidence_percent: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm((p) => ({
      ...p,
      organization_id: organizations[0]?.organization_id || '',
      event_code: eventTypes[0]?.event_code || 'help_button_pressed'
    }));
  }, [organizations, eventTypes]);

  const selectedEvent = useMemo(
    () => eventTypes.find((e) => e.event_code === form.event_code),
    [eventTypes, form.event_code]
  );

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.organization_id) { setError('Selecciona una organización.'); return; }
    if (!form.event_code) { setError('Selecciona el tipo de evento.'); return; }
    if (!form.description.trim()) { setError('La descripción es obligatoria.'); return; }
    try {
      setSubmitting(true);
      await onSubmit({
        organization_id: Number(form.organization_id),
        event_code: form.event_code,
        severity_code: form.severity_code,
        pole_id: form.pole_id ? Number(form.pole_id) : null,
        zone_id: form.zone_id ? Number(form.zone_id) : null,
        description: form.description.trim(),
        risk_score: Number(form.risk_score) || 0,
        confidence_percent: form.confidence_percent === '' ? null : Number(form.confidence_percent),
        metadata: { source: 'manual' }
      });
    } catch (err) {
      setError(err.message || 'No se pudo simular la alerta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="alerts-modal-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <form className="alerts-modal-card alerts-modal-card-md" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="alerts-modal-head">
          <div>
            <h3>Simular alerta</h3>
            <p className="alerts-modal-subtitle">
              Crea un evento manual para probar flujos de atención y trazabilidad.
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
            <span>Organización</span>
            <select value={form.organization_id} onChange={(e) => update('organization_id', e.target.value)}>
              {organizations.map((o) => (
                <option key={o.organization_id} value={o.organization_id}>{o.organization_name}</option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Tipo de evento</span>
            <select value={form.event_code} onChange={(e) => update('event_code', e.target.value)}>
              {eventTypes.map((t) => (
                <option key={t.event_code} value={t.event_code}>
                  {t.event_name} · {CATEGORY_LABEL[t.category] || t.category}
                </option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Severidad</span>
            <select value={form.severity_code} onChange={(e) => update('severity_code', e.target.value)}>
              {SEVERITIES.map((s) => <option key={s.code} value={s.code}>{s.label}</option>)}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Riesgo (0-100)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.risk_score}
              onChange={(e) => update('risk_score', e.target.value)}
            />
          </label>
        </div>

        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Poste asociado</span>
            <select value={form.pole_id} onChange={(e) => update('pole_id', e.target.value)}>
              <option value="">Sin poste</option>
              {poles.map((p) => (
                <option key={p.pole_id} value={p.pole_id}>
                  {p.pole_code} {p.public_label ? `· ${p.public_label}` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Zona asociada</span>
            <select value={form.zone_id} onChange={(e) => update('zone_id', e.target.value)}>
              <option value="">Sin zona</option>
              {zones.map((z) => (
                <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>
              ))}
            </select>
          </label>

          <label className="pole-form-field">
            <span>Confianza %</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.confidence_percent}
              onChange={(e) => update('confidence_percent', e.target.value)}
              placeholder="(opcional)"
            />
          </label>
        </div>

        <label className="pole-form-field">
          <span>Descripción *</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Detalle del evento..."
          />
        </label>

        {selectedEvent?.requires_human_review && (
          <div className="pole-form-warning">
            <AlertTriangle size={14} />
            <span>Este tipo de evento requiere revisión humana — se marcará automáticamente.</span>
          </div>
        )}

        <div className="alerts-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <BellPlus size={14} /> {submitting ? 'Simulando…' : 'Crear alerta'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AlertSimulateModal;

