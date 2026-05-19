const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
const TIMEOUT_MS = 8000;

async function fetchJson(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal,
      ...options
    });
    const text = await res.text().catch(() => '');
    let payload = null;
    if (text) {
      try { payload = JSON.parse(text); } catch (_) { /* texto plano */ }
    }
    if (!res.ok) {
      const message = payload?.error
        || (Array.isArray(payload?.errors) ? payload.errors.join(' · ') : null)
        || text
        || `HTTP ${res.status}`;
      const err = new Error(message);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error(`Timeout al conectar con backend (${TIMEOUT_MS} ms).`);
    if (e instanceof TypeError) throw new Error(`No se pudo conectar con backend en ${API_BASE}.`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function buildQuery(params = {}) {
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === null || v === undefined || v === '' || v === false) return;
    usp.set(k, v);
  });
  const q = usp.toString();
  return q ? `?${q}` : '';
}

export const settingsApi = {
  // Configuración general
  getSettings: (filters = {}) => fetchJson(`/settings${buildQuery(filters)}`),
  getSettingByKey: (key, filters = {}) => fetchJson(`/settings/${encodeURIComponent(key)}${buildQuery(filters)}`),
  updateSetting: (key, data) =>
    fetchJson(`/settings/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(data) }),
  getSettingsAudit: (filters = {}) => fetchJson(`/settings/audit${buildQuery(filters)}`),

  // Organización
  getOrganization: (filters = {}) => fetchJson(`/settings/organization${buildQuery(filters)}`),
  updateOrganization: (data) =>
    fetchJson(`/settings/organization`, { method: 'PUT', body: JSON.stringify(data) }),

  // Usuarios
  getUsers: (filters = {}) => fetchJson(`/settings/users${buildQuery(filters)}`),
  getUserById: (id) => fetchJson(`/settings/users/${id}`),
  updateUser: (id, data) =>
    fetchJson(`/settings/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateUserStatus: (id, data) =>
    fetchJson(`/settings/users/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  updateUserRoles: (id, data) =>
    fetchJson(`/settings/users/${id}/roles`, { method: 'PUT', body: JSON.stringify(data) }),

  // Roles y permisos
  getRoles: () => fetchJson(`/settings/roles`),
  getPermissionMatrix: (filters = {}) => fetchJson(`/settings/roles/matrix${buildQuery(filters)}`),
  updateRolePermissions: (roleId, data) =>
    fetchJson(`/settings/roles/${roleId}/permissions`, { method: 'PUT', body: JSON.stringify(data) }),

  // Catálogos
  getCatalogs: (filters = {}) => fetchJson(`/settings/catalogs${buildQuery(filters)}`),
  updateCatalogItem: (catalog, id, data) =>
    fetchJson(`/settings/catalogs/${catalog}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Simulación (solo entornos no productivos)
  resetDemo: (data = {}) =>
    fetchJson(`/settings/simulation/reset-demo`, { method: 'POST', body: JSON.stringify(data) }),
  clearSimulatedEvents: (data = {}) =>
    fetchJson(`/settings/simulation/clear-simulated-events`, { method: 'POST', body: JSON.stringify(data) })
};
