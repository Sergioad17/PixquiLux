import { useEffect, useState, useCallback } from 'react';
import { Eye, RefreshCw, ShieldBan, BadgeCheck } from 'lucide-react';
import { settingsApi } from '../../services/settingsApi.js';
import { SectionCard } from './SettingsField.jsx';
import UserFormModal from './UserFormModal.jsx';
import UserStatusModal from './UserStatusModal.jsx';

const STATUS_BADGE = {
  active: 'ok', inactive: 'warn', blocked: 'crit'
};

function UsersSettings({ onError, onSaved }) {
  const [filters, setFilters] = useState({ search: '', status_code: '', role_code: '' });
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [statusUser, setStatusUser] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const clean = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) clean[k] = v; });
      const [list, r] = await Promise.all([
        settingsApi.getUsers(clean),
        settingsApi.getRoles()
      ]);
      setRows(list?.rows || []);
      setRoles(r?.rows || []);
    } catch (e) {
      onError?.(e.message || 'No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  }, [filters, onError]);

  useEffect(() => { load(); }, [load]);

  const saveProfile = async (id, data) => {
    setSaving(true);
    try {
      await settingsApi.updateUser(id, data);
      onSaved?.('Datos del usuario actualizados.');
      await load();
      setDetail(null);
    } catch (e) { onError?.(e.message); }
    finally { setSaving(false); }
  };

  const saveRoles = async (id, role_codes) => {
    setSaving(true);
    try {
      await settingsApi.updateUserRoles(id, { role_codes });
      onSaved?.('Roles del usuario actualizados.');
      await load();
      setDetail(null);
    } catch (e) { onError?.(e.message); }
    finally { setSaving(false); }
  };

  const changeStatus = async (id, data) => {
    setSaving(true);
    try {
      await settingsApi.updateUserStatus(id, data);
      onSaved?.('Estado del usuario actualizado.');
      await load();
      setStatusUser(null);
    } catch (e) { onError?.(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="set-section">
      <SectionCard title="Usuarios"
        description="Usuarios que acceden con Google. No se crean manualmente ni manejan contraseña.">
        <div className="set-audit-filters">
          <input className="set-input" placeholder="Buscar por nombre o correo"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))} />
          <select className="set-input" value={filters.status_code}
            onChange={(e) => setFilters((p) => ({ ...p, status_code: e.target.value }))}>
            <option value="">Todos los estados</option>
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
            <option value="blocked">Bloqueado</option>
          </select>
          <select className="set-input" value={filters.role_code}
            onChange={(e) => setFilters((p) => ({ ...p, role_code: e.target.value }))}>
            <option value="">Todos los roles</option>
            {roles.map((r) => <option key={r.role_id} value={r.role_code}>{r.role_name}</option>)}
          </select>
          <button type="button" className="set-btn ghost" onClick={load} disabled={loading}>
            <RefreshCw size={14} /> Actualizar
          </button>
        </div>

        <div className="set-table-wrap">
          <table className="set-table">
            <thead>
              <tr>
                <th>Nombre</th><th>Correo</th><th>Estado</th><th>Roles</th>
                <th>Último inicio</th><th>Verificado</th><th>Creación</th><th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="set-empty">Cargando usuarios…</td></tr>}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={8} className="set-empty">Sin usuarios.</td></tr>
              )}
              {!loading && rows.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td><span className={`set-flag ${STATUS_BADGE[u.status_code] || 'warn'}`}>{u.status_name}</span></td>
                  <td>{(u.roles || []).map((r) => r.role_name).join(', ') || '—'}</td>
                  <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('es-MX') : 'Nunca'}</td>
                  <td>{u.google_email_verified ? <BadgeCheck size={15} className="ic-ok" /> : '—'}</td>
                  <td>{u.created_at ? new Date(u.created_at).toLocaleDateString('es-MX') : '—'}</td>
                  <td className="set-row-actions">
                    <button type="button" className="set-icon-btn" title="Ver detalle / roles"
                      onClick={() => setDetail(u)}>
                      <Eye size={15} />
                    </button>
                    <button type="button" className="set-icon-btn" title="Cambiar estado"
                      onClick={() => setStatusUser(u)}>
                      <ShieldBan size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {detail && (
        <UserFormModal
          user={detail} roles={roles} saving={saving}
          onSaveProfile={saveProfile} onSaveRoles={saveRoles}
          onClose={() => setDetail(null)}
        />
      )}
      {statusUser && (
        <UserStatusModal
          user={statusUser} saving={saving}
          onConfirm={changeStatus} onClose={() => setStatusUser(null)}
        />
      )}
    </div>
  );
}

export default UsersSettings;
