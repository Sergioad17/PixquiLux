import { useEffect, useState, useCallback } from 'react';
import { Users2, SlidersHorizontal } from 'lucide-react';
import { settingsApi } from '../../services/settingsApi.js';
import PermissionMatrix from './PermissionMatrix.jsx';
import RoleFormModal from './RoleFormModal.jsx';
import { SectionCard } from './SettingsField.jsx';

const BASE_ROLES = [
  'Administrador', 'Operador de monitoreo',
  'Técnico de mantenimiento', 'Usuario ciudadano'
];

function RolesSettings({ onError, onSaved }) {
  const [matrix, setMatrix] = useState({ groups: [], roles: [], matrix: {} });
  const [roleStats, setRoleStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editRole, setEditRole] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, r] = await Promise.all([
        settingsApi.getPermissionMatrix(),
        settingsApi.getRoles()
      ]);
      setMatrix(m || { groups: [], roles: [], matrix: {} });
      setRoleStats(r?.rows || []);
    } catch (e) {
      onError?.(e.message || 'No se pudieron cargar los roles.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const saveRole = async (roleId, permissions) => {
    setSaving(true);
    try {
      await settingsApi.updateRolePermissions(roleId, { permissions });
      onSaved?.('Permisos del rol actualizados.');
      await load();
      setEditRole(null);
    } catch (e) {
      onError?.(e.message || 'No se pudieron guardar los permisos.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="set-section">
      <SectionCard title="Roles base"
        description="Roles del sistema. No se crean ni eliminan; solo se ajustan sus permisos.">
        <div className="set-roles-grid">
          {(roleStats.length ? roleStats : BASE_ROLES.map((n) => ({ role_name: n }))).map((r, i) => (
            <div key={r.role_id || i} className="set-role-chip">
              <Users2 size={15} />
              <div>
                <strong>{r.role_name}</strong>
                {r.user_count != null && <small>{r.user_count} usuario(s)</small>}
              </div>
              {r.role_id && (
                <button type="button" className="set-icon-btn"
                  title="Editar permisos del rol"
                  onClick={() => setEditRole(r)}>
                  <SlidersHorizontal size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Matriz de permisos por módulo">
        {loading
          ? <p className="set-empty">Cargando matriz…</p>
          : <PermissionMatrix data={matrix} saving={saving} onSaveRole={saveRole} />}
      </SectionCard>

      {editRole && (
        <RoleFormModal
          role={editRole}
          groups={matrix.groups}
          permissions={matrix.matrix?.[editRole.role_code] || {}}
          saving={saving}
          onClose={() => setEditRole(null)}
          onSave={(perms) => saveRole(editRole.role_id, perms)}
        />
      )}
    </div>
  );
}

export default RolesSettings;
