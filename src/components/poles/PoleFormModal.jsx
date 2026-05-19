import { useEffect, useMemo, useState } from 'react';
import { X, Save, AlertTriangle } from 'lucide-react';

const BASIC_DEVICES = [
  { code: 'led_lamp',       label: 'Luminaria LED' },
  { code: 'ldr',            label: 'Fotocelda LDR' },
  { code: 'pir',            label: 'Sensor PIR' },
  { code: 'current_sensor', label: 'Sensor de corriente' },
  { code: 'help_button',    label: 'Botón de ayuda' },
  { code: 'zigbee_radio',   label: 'Radio Zigbee' }
];

const SMART_DEVICES = [
  ...BASIC_DEVICES,
  { code: 'ptz_camera',     label: 'Cámara PTZ' },
  { code: 'thermal_camera', label: 'Visión térmica' },
  { code: 'microphone',     label: 'Micrófono' },
  { code: 'speaker',        label: 'Bocina' },
  { code: 'cellular_modem', label: 'Módem 4G' },
  { code: 'edge_ai',        label: 'Edge AI' }
];

const INTENSITY_OPTIONS = [0, 30, 70, 100];

function defaultFormState(initialData, catalogs) {
  const firstOrg = catalogs?.organizations?.[0]?.organization_id ?? null;
  const activeStatus = catalogs?.pole_statuses?.find((s) => s.status_code === 'active')?.pole_status_id ?? null;
  const basicModel = catalogs?.pole_models?.find((m) => m.model_code === 'basic_monitoring')?.pole_model_id ?? null;

  return {
    organization_id: firstOrg,
    pole_status_id: activeStatus,
    pole_model_id: basicModel,
    pole_code: '',
    public_label: '',
    zone_id: '',
    latitude: '',
    longitude: '',
    coverage_radius_m: 35,
    installation_date: '',
    mesh_address: '',
    gateway_pole_id: '',
    is_simulated: true,
    initial_intensity_percent: 30,
    is_night_mode: true,
    communication_online: true,
    is_gateway: false,
    devices: [],
    ...(initialData || {})
  };
}

function PoleFormModal({ open, mode, initialData, catalogs, onClose, onSubmit }) {
  const [form, setForm] = useState(() => defaultFormState(initialData, catalogs));
  const [errors, setErrors] = useState([]);
  const [showTypeWarning, setShowTypeWarning] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(defaultFormState(initialData, catalogs));
      setErrors([]);
      setShowTypeWarning(false);
    }
  }, [open, initialData, catalogs]);

  const model = useMemo(
    () => catalogs.pole_models.find((m) => m.pole_model_id === Number(form.pole_model_id)) || null,
    [catalogs.pole_models, form.pole_model_id]
  );
  const isSmart = !!model?.has_camera;

  const deviceCatalog = isSmart ? SMART_DEVICES : BASIC_DEVICES;

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const toggleDevice = (code) => {
    setForm((p) => {
      const set = new Set((p.devices || []).map((d) => d.type_code));
      if (set.has(code)) set.delete(code);
      else set.add(code);
      return { ...p, devices: Array.from(set).map((c) => ({ type_code: c })) };
    });
  };

  const handleChangeModel = (value) => {
    if (mode === 'edit' && form.pole_model_id && Number(value) !== Number(form.pole_model_id)) {
      setShowTypeWarning(true);
    }
    update('pole_model_id', Number(value));
    update('devices', []);
  };

  // Sincronizar dispositivos por defecto cuando cambia el modelo
  useEffect(() => {
    if (!model) return;
    if (form.devices && form.devices.length) return;
    update('devices', deviceCatalog.map((d) => ({ type_code: d.code })));
    if (!isSmart && form.is_gateway) update('is_gateway', false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model?.pole_model_id]);

  const validate = () => {
    const e = [];
    if (!form.pole_code?.trim()) e.push('El código del poste es obligatorio.');
    if (!form.pole_model_id) e.push('Selecciona el tipo de poste.');
    if (!form.pole_status_id) e.push('Selecciona el estado inicial.');
    if (!form.zone_id) e.push('La zona es obligatoria.');
    if (form.latitude === '' || form.latitude === null) e.push('La latitud es obligatoria.');
    if (form.longitude === '' || form.longitude === null) e.push('La longitud es obligatoria.');
    const intensity = Number(form.initial_intensity_percent);
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 100) {
      e.push('La intensidad debe estar entre 0 y 100.');
    }
    if (!isSmart && (form.devices || []).some((d) => ['ptz_camera','thermal_camera','microphone','speaker','cellular_modem','edge_ai'].includes(d.type_code))) {
      e.push('Un poste básico no puede tener cámara, micrófono, módem ni visión térmica.');
    }
    return e;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (found.length) return;

    onSubmit({
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      coverage_radius_m: Number(form.coverage_radius_m) || 35,
      initial_intensity_percent: Number(form.initial_intensity_percent),
      zone_id: form.zone_id ? Number(form.zone_id) : null,
      gateway_pole_id: form.gateway_pole_id ? Number(form.gateway_pole_id) : null,
      pole_status_id: Number(form.pole_status_id),
      pole_model_id: Number(form.pole_model_id),
      organization_id: Number(form.organization_id),
      pole_id: initialData?.pole_id
    });
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <form className="modal-card pole-form-modal" onSubmit={handleSubmit}>
        <div className="pole-modal-head">
          <div>
            <h3>{mode === 'create' ? 'Registrar poste' : `Editar poste ${form.pole_code || ''}`}</h3>
            <p className="pole-modal-subtitle">
              {mode === 'create'
                ? 'Configura el nuevo poste y sus dispositivos.'
                : 'Actualiza datos generales, comunicación y dispositivos.'}
            </p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {errors.length > 0 && (
          <div className="pole-form-errors">
            {errors.map((e, idx) => <p key={idx}><AlertTriangle size={12} /> {e}</p>)}
          </div>
        )}

        {showTypeWarning && (
          <div className="pole-form-warning">
            <AlertTriangle size={14} />
            <span>Cambiar el tipo de poste puede modificar los dispositivos asociados.</span>
          </div>
        )}

        <div className="pole-form-grid">
          <Section title="Información general">
            <Field label="Código del poste *">
              <input
                value={form.pole_code}
                onChange={(e) => update('pole_code', e.target.value)}
                disabled={mode === 'edit'}
                placeholder="Ej. P-006"
              />
            </Field>
            <Field label="Etiqueta pública">
              <input value={form.public_label} onChange={(e) => update('public_label', e.target.value)} />
            </Field>
            <Field label="Tipo de poste *">
              <select
                value={form.pole_model_id || ''}
                onChange={(e) => handleChangeModel(e.target.value)}
              >
                <option value="">Selecciona</option>
                {catalogs.pole_models.map((m) => (
                  <option key={m.pole_model_id} value={m.pole_model_id}>{m.model_name}</option>
                ))}
              </select>
            </Field>
            <Field label="Zona *">
              <select value={form.zone_id || ''} onChange={(e) => update('zone_id', e.target.value)}>
                <option value="">Selecciona</option>
                {catalogs.zones.map((z) => (
                  <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>
                ))}
              </select>
            </Field>
            <Field label="Estado inicial *">
              <select value={form.pole_status_id || ''} onChange={(e) => update('pole_status_id', e.target.value)}>
                <option value="">Selecciona</option>
                {catalogs.pole_statuses.map((s) => (
                  <option key={s.pole_status_id} value={s.pole_status_id}>{s.status_name}</option>
                ))}
              </select>
            </Field>
            <Field label="Latitud *">
              <input type="number" step="0.000001" value={form.latitude} onChange={(e) => update('latitude', e.target.value)} />
            </Field>
            <Field label="Longitud *">
              <input type="number" step="0.000001" value={form.longitude} onChange={(e) => update('longitude', e.target.value)} />
            </Field>
            <Field label="Radio de cobertura (m)">
              <input type="number" min="1" value={form.coverage_radius_m} onChange={(e) => update('coverage_radius_m', e.target.value)} />
            </Field>
            <Field label="Fecha de instalación">
              <input type="date" value={form.installation_date || ''} onChange={(e) => update('installation_date', e.target.value)} />
            </Field>
            <Field label="¿Es simulado?">
              <select value={form.is_simulated ? '1' : '0'} onChange={(e) => update('is_simulated', e.target.value === '1')}>
                <option value="1">Sí</option>
                <option value="0">No</option>
              </select>
            </Field>
          </Section>

          <Section title="Comunicación">
            <Field label="Dirección mesh / Zigbee">
              <input value={form.mesh_address || ''} onChange={(e) => update('mesh_address', e.target.value)} />
            </Field>
            <Field label="Comunicación en línea">
              <select value={form.communication_online ? '1' : '0'} onChange={(e) => update('communication_online', e.target.value === '1')}>
                <option value="1">Sí</option>
                <option value="0">No</option>
              </select>
            </Field>
            {isSmart ? (
              <Field label="¿Es gateway?">
                <select value={form.is_gateway ? '1' : '0'} onChange={(e) => update('is_gateway', e.target.value === '1')}>
                  <option value="0">No</option>
                  <option value="1">Sí</option>
                </select>
              </Field>
            ) : (
              <Field label="Gateway asociado">
                <select value={form.gateway_pole_id || ''} onChange={(e) => update('gateway_pole_id', e.target.value)}>
                  <option value="">Sin gateway</option>
                  {catalogs.gateway_poles.map((g) => (
                    <option key={g.pole_id} value={g.pole_id}>{g.pole_code} — {g.public_label || ''}</option>
                  ))}
                </select>
              </Field>
            )}
          </Section>

          <Section title="Configuración inicial">
            <Field label="Intensidad inicial">
              <select value={form.initial_intensity_percent} onChange={(e) => update('initial_intensity_percent', Number(e.target.value))}>
                {INTENSITY_OPTIONS.map((v) => <option key={v} value={v}>{v}%</option>)}
              </select>
            </Field>
            <Field label="Modo nocturno">
              <select value={form.is_night_mode ? '1' : '0'} onChange={(e) => update('is_night_mode', e.target.value === '1')}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </Field>
          </Section>

          <Section title={`Dispositivos del poste ${isSmart ? '(inteligente)' : '(básico)'}`}>
            <div className="pole-form-devices">
              {deviceCatalog.map((d) => {
                const selected = (form.devices || []).some((x) => x.type_code === d.code);
                return (
                  <label key={d.code} className={`pole-device-chip ${selected ? 'on' : ''}`}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleDevice(d.code)}
                    />
                    <span>{d.label}</span>
                  </label>
                );
              })}
            </div>
          </Section>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn">
            <Save size={14} /> {mode === 'create' ? 'Registrar poste' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <fieldset className="pole-form-section">
      <legend>{title}</legend>
      <div className="pole-form-section-grid">{children}</div>
    </fieldset>
  );
}

function Field({ label, children }) {
  return (
    <label className="pole-form-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default PoleFormModal;
