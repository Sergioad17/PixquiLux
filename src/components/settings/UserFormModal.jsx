import { useEffect, useState } from 'react';
import { X, BadgeCheck, ShieldX } from 'lucide-react';

/**
 * Detalle / edición de usuario.
 * Campos de Google (subject, email verified, correo) son de solo lectura.
 * No existe contraseña en ningún punto.
 */
function UserFormModal({ user, roles = [], saving, onSaveProfile, onSaveRoles, onClose }) {
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [roleCodes, setRoleCodes] = useState((user?.roles || []).map((r) => r.role_code));

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setRoleCodes((user?.roles || []).map((r) => r.role_code));
  }, [user]);

  const toggleRole = (code) => {
    setRoleCodes((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]);
  };

  return (
    <div className="set-modal-overlay" role="dialog" aria-modal="true">
      <div className="set-modal-card set-modal-wide">
        <header className="set-modal-head">
          <h3>Usuario · {user?.full_name}</h3>
          <button type="button" className="set-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <div className="set-modal-body">
          <div className="set-user-head">
            {user?.google_picture_url
              ? <img src={user.google_picture_url} alt="" className="set-avatar" />
              : <div className="set-avatar set-avatar-ph">{(user?.full_name || '?')[0]}</div>}
            <div>
              <strong>{user?.email}</strong>
              <div className="set-user-flags">
                {user?.google_email_verified
                  ? <span className="set-flag ok"><BadgeCheck size={13} /> Correo verificado por Google</span>
                  : <span className="set-flag crit"><ShieldX size={13} /> Correo no verificado</span>}
                <span className={`set-flag ${user?.status_code === 'active' ? 'ok' : user?.status_code === 'blocked' ? 'crit' : 'warn'}`}>
                  {user?.status_name}
                </span>
              </div>
            </div>
          </div>

          <div className="set-grid-2">
            <label className="set-field">
              <span className="set-field-label">Nombre</span>
              <input className="set-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </label>
            <label className="set-field">
              <span className="set-field-label">Teléfono (opcional)</span>
              <input className="set-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <label className="set-field">
              <span className="set-field-label">Correo (Google, solo lectura)</span>
              <input className="set-input" value={user?.email || ''} disabled />
            </label>
            <label className="set-field">
              <span className="set-field-label">Google subject (solo lectura)</span>
              <input className="set-input" value={user?.google_subject || '—'} disabled />
            </label>
            <label className="set-field">
              <span className="set-field-label">Último inicio de sesión</span>
              <input className="set-input"
                value={user?.last_login_at ? new Date(user.last_login_at).toLocaleString('es-MX') : 'Nunca'}
                disabled />
            </label>
            <label className="set-field">
              <span className="set-field-label">Fecha de creación</span>
              <input className="set-input"
                value={user?.created_at ? new Date(user.created_at).toLocaleString('es-MX') : '—'}
                disabled />
            </label>
          </div>

          <div className="set-card">
            <header className="set-card-head"><h3>Roles asignados</h3></header>
            <div className="set-card-body set-roles-pick">
              {roles.map((r) => (
                <label key={r.role_id} className="set-toggle">
                  <input type="checkbox" checked={roleCodes.includes(r.role_code)}
                    disabled={saving} onChange={() => toggleRole(r.role_code)} />
                  <span className="set-toggle-track"><span className="set-toggle-thumb" /></span>
                  <span className="set-toggle-label">{r.role_name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <footer className="set-modal-foot">
          <button type="button" className="set-btn ghost" onClick={onClose} disabled={saving}>
            Cerrar
          </button>
          <button type="button" className="set-btn ghost" disabled={saving}
            onClick={() => onSaveRoles(user.user_id, roleCodes)}>
            Guardar roles
          </button>
          <button type="button" className="set-btn primary" disabled={saving}
            onClick={() => onSaveProfile(user.user_id, { full_name: fullName, phone })}>
            {saving ? 'Guardando…' : 'Guardar datos'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default UserFormModal;
