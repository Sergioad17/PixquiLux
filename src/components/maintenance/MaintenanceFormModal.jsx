import { useEffect, useMemo, useState } from 'react';
import { X, Save, AlertTriangle } from 'lucide-react';

const SOURCES = [
  ['manual', 'Manual'],
  ['sensor', 'Sensor'],
  ['camara', 'Cámara'],
  ['sistema', 'Sistema'],
  ['simulacion', 'Simulación']
];

const SMART_TYPES = new Set([
  'camera_obstructed', 'camera_offline', 'night_vision_failure', 'thermal_failure'
]);

function MaintenanceFormModal({ report, catalogs, onClose, onSubmit }) {
  const isEdit = !!report?.maintenance_report_id;
  const organizations = catalogs?.organizations || [];
  const types = catalogs?.types || [];
  const zones = catalogs?.zones || [];
  const poles = catalogs?.poles || [];

  const [form, setForm] = useState({
    organization_id: report?.organization_id || organizations[0]?.organization_id || '',
    maintenance_report_type_code: report?.type_code || types[0]?.type_code || '',
    pole_id: report?.pole_id || '',
    zone_id: report?.zone_id || '',
    priority: report?.priority || 3,
    title: report?.title || '',
    description: report?.description || '',
    source: report?.source || 'manual',
    status_code: report?.status_code || 'pending',
    related_event_id: report?.related_event_id || '',
    related_diagnostic_id: report?.related_diagnostic_id || '',
    observations: report?.metadata?.observations || ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit && !form.organization_id && organizations[0]) {
      setForm((p) => ({ ...p, organization_id: organizations[0].organization_id }));
    }
  }, [organizations, isEdit, form.organization_id]);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const selectedPole = useMemo(
    () => poles.find((p) => String(p.pole_id) === String(form.pole_id)),
    [poles, form.pole_id]
  );

  const selectedZone = useMemo(
    () => zones.find((z) => String(z.zone_id) === String(form.zone_id)),
    [zones, form.zone_id]
  );

  const resolvedOrgId = selectedPole?.organization_id
    || selectedZone?.organization_id
    || form.organization_id
    || organizations[0]?.organization_id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.maintenance_report_type_code) { setError('El tipo de reporte es obligatorio.'); return; }
    if (!form.priority) { setError('La prioridad es obligatoria.'); return; }
    if (!form.pole_id && !form.zone_id) { setError('Debe seleccionarse un poste o una zona.'); return; }
    if (!form.description.trim() && !form.title.trim()) {
      setError('La descripción o el título son obligatorios.');
      return;
    }
    if (SMART_TYPES.has(form.maintenance_report_type_code) && form.pole_id && selectedPole && !selectedPole.public_label) {
      // aviso suave; el backend valida a fondo
    }

    const payload = {
      organization_id: Number(resolvedOrgId) || undefined,
      maintenance_report_type_code: form.maintenance_report_type_code,
      pole_id: form.pole_id ? Number(form.pole_id) : null,
      zone_id: form.zone_id ? Number(form.zone_id) : null,
      priority: Number(form.priority),
      title: form.title.trim() || undefined,
      description: form.description.trim() || null,
      source: form.source,
      status_code: isEdit ? undefined : form.status_code,
      related_event_id: form.related_event_id ? Number(form.related_event_id) : null,
      related_diagnostic_id: form.related_diagnostic_id ? Number(form.related_diagnostic_id) : null,
      metadata: { observations: form.observations.trim() || undefined }
    };

    try {
      setSubmitting(true);
      await onSubmit(payload, isEdit ? report.maintenance_report_id : null);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="maintenance-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="maintenance-modal-card maintenance-modal-card-md" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="maintenance-modal-head">
          <div>
            <h3>{isEdit ? `Editar reporte #${report.maintenance_report_id}` : 'Nuevo reporte de mantenimiento'}</h3>
            <p className="maintenance-modal-subtitle">
              Registra la falla y vincúlala con poste, zona, alerta o diagnóstico.
            </p>
          </div>
          <button type="button" className="maintenance-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="pole-form-errors"><p><AlertTriangle size={12} /> {error}</p></div>
        )}

        <h4 className="maintenance-section-title">Información general</h4>
        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Tipo de reporte *</span>
            <select value={form.maintenance_report_type_code} onChange={(e) => update('maintenance_report_type_code', e.target.value)}>
              {types.map((t) => <option key={t.type_code} value={t.type_code}>{t.type_name}</option>)}
            </select>
          </label>
          <label className="pole-form-field">
            <span>Prioridad *</span>
            <select value={form.priority} onChange={(e) => update('priority', e.target.value)}>
              <option value={1}>1 · Baja</option>
              <option value={2}>2 · Media baja</option>
              <option value={3}>3 · Media</option>
              <option value={4}>4 · Alta</option>
              <option value={5}>5 · Crítica</option>
            </select>
          </label>
          <label className="pole-form-field">
            <span>Origen</span>
            <select value={form.source} onChange={(e) => update('source', e.target.value)}>
              {SOURCES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </label>
          {!isEdit && (
            <label className="pole-form-field">
              <span>Estado inicial</span>
              <select value={form.status_code} onChange={(e) => update('status_code', e.target.value)}>
                <option value="pending">Pendiente</option>
                <option value="in_review">En revisión</option>
              </select>
            </label>
          )}
        </div>

        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Poste relacionado</span>
            <select value={form.pole_id} onChange={(e) => update('pole_id', e.target.value)}>
              <option value="">Sin poste</option>
              {poles.map((p) => (
                <option key={p.pole_id} value={p.pole_id}>
                  {p.pole_code}{p.public_label ? ` · ${p.public_label}` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="pole-form-field">
            <span>Zona relacionada</span>
            <select value={form.zone_id} onChange={(e) => update('zone_id', e.target.value)}>
              <option value="">Sin zona</option>
              {zones.map((z) => <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>)}
            </select>
          </label>
        </div>

        <label className="pole-form-field">
          <span>Título</span>
          <input
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Resumen corto de la falla"
          />
        </label>

        <label className="pole-form-field">
          <span>Descripción *</span>
          <textarea rows={3} value={form.description} onChange={(e) => update('description', e.target.value)}
            placeholder="Detalle de la falla observada..." />
        </label>

        <h4 className="maintenance-section-title">Relaciones opcionales</h4>
        <div className="pole-form-section-grid">
          <label className="pole-form-field">
            <span>Alerta relacionada (ID)</span>
            <input type="number" value={form.related_event_id}
              onChange={(e) => update('related_event_id', e.target.value)} placeholder="(opcional)" />
          </label>
          <label className="pole-form-field">
            <span>Diagnóstico relacionado (ID)</span>
            <input type="number" value={form.related_diagnostic_id}
              onChange={(e) => update('related_diagnostic_id', e.target.value)} placeholder="(opcional)" />
          </label>
        </div>

        <label className="pole-form-field">
          <span>Observaciones</span>
          <textarea rows={2} value={form.observations} onChange={(e) => update('observations', e.target.value)}
            placeholder="Notas técnicas adicionales..." />
        </label>

        <div className="maintenance-modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <Save size={14} /> {submitting ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear reporte'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default MaintenanceFormModal;
