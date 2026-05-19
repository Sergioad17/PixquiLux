import { useEffect, useMemo, useState } from 'react';
import { X, PlayCircle, AlertTriangle } from 'lucide-react';

const COMMON_SIMULATIONS = [
  { code: 'restore_normal',     label: 'Encender al 100% (restaurar)', severity: 'info',     intensity: '100%' },
  { code: 'energy_saving',      label: 'Activar modo ahorro 30%',      severity: 'info',     intensity: '30%' },
  { code: 'motion_detected',    label: 'Movimiento detectado',         severity: 'low',      intensity: '70%' },
  { code: 'help_button_pressed',label: 'Botón de ayuda presionado',    severity: 'critical', intensity: '100%' },
  { code: 'lamp_failure',       label: 'Falla de luminaria',           severity: 'high',     intensity: '0%' },
  { code: 'low_illumination',   label: 'Baja iluminación',             severity: 'medium',   intensity: '30%' },
  { code: 'offline',            label: 'Sin conexión',                 severity: 'medium',   intensity: '0%' }
];

const SMART_SIMULATIONS = [
  { code: 'camera_obstructed',     label: 'Cámara obstruida',         severity: 'high',     intensity: '100%' },
  { code: 'aggressive_motion',     label: 'Movimiento brusco',        severity: 'high',     intensity: '100%' },
  { code: 'scream_detected',       label: 'Grito / sonido anormal',   severity: 'high',     intensity: '100%' },
  { code: 'possible_weapon',       label: 'Posible objeto peligroso', severity: 'critical', intensity: '100%' },
  { code: 'thermal_activated',     label: 'Visión térmica activada',  severity: 'medium',   intensity: '100%' },
  { code: 'night_vision_activated',label: 'Visión nocturna activada', severity: 'low',      intensity: '100%' }
];

const SEVERITY_TONE = {
  info: 'neutral', low: 'soft', medium: 'warn', high: 'critical', critical: 'critical'
};

function PoleSimulateModal({ pole, onClose, onSubmit }) {
  const allSimulations = useMemo(
    () => [...COMMON_SIMULATIONS, ...(pole?.has_camera ? SMART_SIMULATIONS : [])],
    [pole]
  );
  const [simulationType, setSimulationType] = useState(allSimulations[0]?.code || '');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSimulationType(allSimulations[0]?.code || '');
    setDescription('');
    setError('');
  }, [pole?.pole_id, allSimulations]);

  if (!pole) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!simulationType) {
      setError('Selecciona un tipo de evento.');
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit({ simulation_type: simulationType, description: description.trim() });
    } catch (err) {
      setError(err.message || 'No se pudo simular el evento.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card pole-form-modal" onSubmit={handleSubmit}>
        <div className="pole-modal-head">
          <div>
            <h3>Simular evento</h3>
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

        <div className="pole-sim-grid">
          {allSimulations.map((s) => {
            const active = simulationType === s.code;
            const tone = SEVERITY_TONE[s.severity] || 'neutral';
            return (
              <label key={s.code} className={`pole-sim-option ${active ? 'on' : ''}`}>
                <input
                  type="radio"
                  name="simulation_type"
                  value={s.code}
                  checked={active}
                  onChange={() => setSimulationType(s.code)}
                />
                <div className="pole-sim-option-body">
                  <span className="pole-sim-option-label">{s.label}</span>
                  <span className={`pole-badge pole-badge-${tone}`}>{s.severity}</span>
                </div>
                <span className="pole-sim-option-meta">Intensidad objetivo: {s.intensity}</span>
              </label>
            );
          })}
        </div>

        <label className="pole-form-field">
          <span>Descripción (opcional)</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notas adicionales para el evento o la bitácora..."
          />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            <PlayCircle size={14} /> {submitting ? 'Simulando…' : 'Ejecutar simulación'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PoleSimulateModal;
