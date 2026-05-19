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

export const alertsApi = {
  getCatalogs: () => fetchJson(`/alerts/catalogs`),
  getAlerts: (filters = {}) => fetchJson(`/alerts${buildQuery(filters)}`),
  getAlertById: (id) => fetchJson(`/alerts/${id}`),
  getAlertsSummary: (filters = {}) => fetchJson(`/alerts/summary${buildQuery(filters)}`),
  updateAlertStatus: (id, data) =>
    fetchJson(`/alerts/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  updateAlertSeverity: (id, data) =>
    fetchJson(`/alerts/${id}/severity`, { method: 'PATCH', body: JSON.stringify(data) }),
  createMaintenanceFromAlert: (id, data) =>
    fetchJson(`/alerts/${id}/maintenance`, { method: 'POST', body: JSON.stringify(data) }),
  createLightingCommandFromAlert: (id, data) =>
    fetchJson(`/alerts/${id}/lighting-command`, { method: 'POST', body: JSON.stringify(data) }),
  getAlertAudit: (id, filters = {}) =>
    fetchJson(`/alerts/${id}/audit${buildQuery(filters)}`),
  simulateAlert: (data) =>
    fetchJson(`/alerts/simulate`, { method: 'POST', body: JSON.stringify(data) })
};
