import { Fragment, useEffect, useMemo, useState } from 'react';

/**
 * Matriz de permisos por rol. Permite activar/desactivar permisos y
 * guardar los cambios por rol (trazabilidad la registra el backend).
 *
 * Props:
 *  - data: { groups, roles, matrix }
 *  - saving
 *  - onSaveRole(roleId, permissions)  -> Promise
 */
function PermissionMatrix({ data, saving, onSaveRole }) {
  const { groups = [], roles = [], matrix = {} } = data || {};
  const [draft, setDraft] = useState(matrix);

  useEffect(() => { setDraft(matrix); }, [matrix]);

  const dirtyByRole = useMemo(() => {
    const out = {};
    for (const r of roles) {
      out[r.role_code] = JSON.stringify(draft[r.role_code]) !== JSON.stringify(matrix[r.role_code]);
    }
    return out;
  }, [draft, matrix, roles]);

  const toggle = (roleCode, permCode) => {
    setDraft((prev) => ({
      ...prev,
      [roleCode]: { ...(prev[roleCode] || {}), [permCode]: !prev?.[roleCode]?.[permCode] }
    }));
  };

  if (!roles.length) return <p className="set-empty">No hay roles para mostrar.</p>;

  return (
    <div className="set-matrix-wrap">
      <table className="set-matrix">
        <thead>
          <tr>
            <th className="set-matrix-perm">Permiso</th>
            {roles.map((r) => (
              <th key={r.role_id} className="set-matrix-role">
                {r.role_name}
                <button
                  type="button"
                  className="set-btn primary xs"
                  disabled={saving || !dirtyByRole[r.role_code]}
                  onClick={() => onSaveRole(r.role_id, draft[r.role_code] || {})}
                >
                  Guardar
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.module}>
              <tr className="set-matrix-group">
                <td colSpan={roles.length + 1}>{g.label}</td>
              </tr>
              {g.permissions.map((p) => (
                <tr key={p.code}>
                  <td className="set-matrix-perm">{p.label}</td>
                  {roles.map((r) => (
                    <td key={r.role_id} className="set-matrix-cell">
                      <input
                        type="checkbox"
                        checked={!!draft?.[r.role_code]?.[p.code]}
                        disabled={saving || r.role_code === 'admin'}
                        onChange={() => toggle(r.role_code, p.code)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
      <small className="set-field-hint">
        El rol Administrador conserva todos los permisos por seguridad.
      </small>
    </div>
  );
}

export default PermissionMatrix;
