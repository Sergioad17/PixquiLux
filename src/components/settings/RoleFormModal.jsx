import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Edición de permisos de un rol concreto (vista enfocada).
 * Los roles base no se crean ni eliminan; solo se ajustan sus permisos.
 */
function RoleFormModal({ role, groups = [], permissions = {}, saving, onSave, onClose }) {
  const [draft, setDraft] = useState(permissions);
  useEffect(() => { setDraft(permissions); }, [permissions]);

  const isAdmin = role?.role_code === 'admin';

  return (
    <div className="set-modal-overlay" role="dialog" aria-modal="true">
      <div className="set-modal-card set-modal-wide">
        <header className="set-modal-head">
          <h3>Permisos · {role?.role_name}</h3>
          <button type="button" className="set-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>
        <div className="set-modal-body">
          {isAdmin && (
            <div className="set-warn">El rol Administrador conserva todos los permisos.</div>
          )}
          {groups.map((g) => (
            <div key={g.module} className="set-card">
              <header className="set-card-head"><h3>{g.label}</h3></header>
              <div className="set-card-body">
                {g.permissions.map((p) => (
                  <label key={p.code} className="set-toggle">
                    <input
                      type="checkbox"
                      checked={!!draft?.[p.code]}
                      disabled={saving || isAdmin}
                      onChange={() => setDraft((prev) => ({ ...prev, [p.code]: !prev?.[p.code] }))}
                    />
                    <span className="set-toggle-track"><span className="set-toggle-thumb" /></span>
                    <span className="set-toggle-label">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <footer className="set-modal-foot">
          <button type="button" className="set-btn ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="button" className="set-btn primary" disabled={saving || isAdmin}
            onClick={() => onSave(draft)}>
            {saving ? 'Guardando…' : 'Guardar permisos'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default RoleFormModal;
