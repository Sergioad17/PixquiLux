/**
 * Controles reutilizables del apartado Configuración.
 * Diseño limpio y administrativo, sin animaciones.
 */

export function TextField({ label, value, onChange, placeholder, type = 'text', disabled, hint }) {
  return (
    <label className="set-field">
      <span className="set-field-label">{label}</span>
      <input
        type={type}
        className="set-input"
        value={value ?? ''}
        placeholder={placeholder || ''}
        disabled={disabled}
        onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
      />
      {hint && <small className="set-field-hint">{hint}</small>}
    </label>
  );
}

export function NumberField(props) {
  return <TextField {...props} type="number" />;
}

export function SelectField({ label, value, onChange, options = [], disabled, hint }) {
  return (
    <label className="set-field">
      <span className="set-field-label">{label}</span>
      <select
        className="set-input"
        value={value ?? ''}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {hint && <small className="set-field-hint">{hint}</small>}
    </label>
  );
}

export function ToggleField({ label, value, onChange, disabled, hint }) {
  return (
    <label className={`set-toggle ${disabled ? 'is-disabled' : ''}`}>
      <input
        type="checkbox"
        checked={!!value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="set-toggle-track" aria-hidden="true"><span className="set-toggle-thumb" /></span>
      <span className="set-toggle-label">
        {label}
        {hint && <small className="set-field-hint"> {hint}</small>}
      </span>
    </label>
  );
}

export function TagsField({ label, value = [], onChange, placeholder, hint }) {
  const text = Array.isArray(value) ? value.join(', ') : '';
  return (
    <label className="set-field">
      <span className="set-field-label">{label}</span>
      <input
        type="text"
        className="set-input"
        value={text}
        placeholder={placeholder || 'separar con comas'}
        onChange={(e) => onChange(
          e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
        )}
      />
      {hint && <small className="set-field-hint">{hint}</small>}
    </label>
  );
}

/**
 * Pie de sección con acciones (Guardar / Restaurar). Sin animaciones.
 */
export function SectionActions({ onSave, onReset, dirty, saving, saveLabel = 'Guardar cambios' }) {
  return (
    <div className="set-section-actions">
      {onReset && (
        <button type="button" className="set-btn ghost" onClick={onReset} disabled={saving}>
          Restaurar valores por defecto
        </button>
      )}
      {onSave && (
        <button
          type="button"
          className="set-btn primary"
          onClick={onSave}
          disabled={saving || !dirty}
        >
          {saving ? 'Guardando…' : saveLabel}
        </button>
      )}
    </div>
  );
}

export function SectionCard({ title, description, children }) {
  return (
    <div className="set-card">
      {(title || description) && (
        <header className="set-card-head">
          {title && <h3>{title}</h3>}
          {description && <p>{description}</p>}
        </header>
      )}
      <div className="set-card-body">{children}</div>
    </div>
  );
}
