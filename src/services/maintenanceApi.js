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
      try { payload = JSON.parse(text); } catch (_) { /* texto */ }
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
    if (v !== null && v !== undefined && v !== '' && v !== false) usp.set(k, v);
  });
  const q = usp.toString();
  return q ? `?${q}` : '';
}

export const maintenanceApi = {
  getCatalogs: () => fetchJson(`/maintenance/catalogs`),
  getMaintenanceReports: (filters = {}) => fetchJson(`/maintenance${buildQuery(filters)}`),
  getMaintenanceSummary: (filters = {}) => fetchJson(`/maintenance/summary${buildQuery(filters)}`),
  getMaintenanceById: (id) => fetchJson(`/maintenance/${id}`),

  createMaintenanceReport: (data) =>
    fetchJson(`/maintenance`, { method: 'POST', body: JSON.stringify(data) }),
  updateMaintenanceReport: (id, data) =>
    fetchJson(`/maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  changeMaintenanceStatus: (id, data) =>
    fetchJson(`/maintenance/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  assignMaintenance: (id, data) =>
    fetchJson(`/maintenance/${id}/assign`, { method: 'PATCH', body: JSON.stringify(data) }),

  createWorkOrder: (id, data) =>
    fetchJson(`/maintenance/${id}/work-order`, { method: 'POST', body: JSON.stringify(data) }),
  updateWorkOrder: (woId, data) =>
    fetchJson(`/maintenance/work-orders/${woId}`, { method: 'PUT', body: JSON.stringify(data) }),

  closeMaintenance: (id, data) =>
    fetchJson(`/maintenance/${id}/close`, { method: 'POST', body: JSON.stringify(data) }),
  cancelMaintenance: (id, data) =>
    fetchJson(`/maintenance/${id}/cancel`, { method: 'POST', body: JSON.stringify(data) }),

  getMaintenanceAudit: (id, filters = {}) =>
    fetchJson(`/maintenance/${id}/audit${buildQuery(filters)}`),
  getMaintenanceTimeline: (id) =>
    fetchJson(`/maintenance/${id}/timeline`),

  createFromAlert: (eventId, data) =>
    fetchJson(`/maintenance/from-alert/${eventId}`, { method: 'POST', body: JSON.stringify(data) }),
  createFromDiagnostic: (diagnosticId, data) =>
    fetchJson(`/maintenance/from-diagnostic/${diagnosticId}`, { method: 'POST', body: JSON.stringify(data) })
};
