import { X, ShieldAlert } from 'lucide-react';

/**
 * Confirmación antes de guardar una sección de configuración.
 * Para acciones sensibles puede exigir una nota.
 */
function SettingSaveModal({
  title = 'Confirmar cambios',
  sectionLabel,
  sensitive = false,
  requireNote = false,
  note = '',
  onNoteChange,
  onConfirm,
  onClose,
  saving
}) {
  const noteMissing = requireNote && !String(note).trim();

  return (
    <div className="set-modal-overlay" role="dialog" aria-modal="true">
      <div className="set-modal-card">
        <header className="set-modal-head">
          <h3>{title}</h3>
          <button type="button" className="set-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <div className="set-modal-body">
          <p>
            Se guardarán los cambios de la sección <strong>{sectionLabel}</strong>.
            La acción quedará registrada en la auditoría de configuración.
          </p>

          {sensitive && (
            <div className="set-warn">
              <ShieldAlert size={15} />
              <span>Esta es una acción sensible y se registrará en la bitácora del sistema.</span>
            </div>
          )}

          {requireNote && (
            <label className="set-field">
              <span className="set-field-label">Nota / justificación (obligatoria)</span>
              <textarea
                className="set-input"
                rows={3}
                value={note}
                onChange={(e) => onNoteChange?.(e.target.value)}
                placeholder="Describe el motivo del cambio…"
              />
            </label>
          )}
        </div>

        <footer className="set-modal-foot">
          <button type="button" className="set-btn ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            type="button"
            className="set-btn primary"
            onClick={onConfirm}
            disabled={saving || noteMissing}
          >
            {saving ? 'Guardando…' : 'Confirmar y guardar'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default SettingSaveModal;
