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
    if (text) { try { payload = JSON.parse(text); } catch (_) { /* texto plano */ } }
    if (!res.ok) {
      const message = payload?.error
        || (Array.isArray(payload?.errors) ? payload.errors.join(' · ') : null)
        || text || `HTTP ${res.status}`;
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

export const routesApi = {
  getCatalogs: () => fetchJson('/safe-routes/catalogs'),
  getRouteNodes: (organizationId) =>
    fetchJson(`/safe-routes/nodes${buildQuery({ organization_id: organizationId })}`),
  getRouteEdges: (organizationId) =>
    fetchJson(`/safe-routes/edges${buildQuery({ organization_id: organizationId })}`),

  calculateSafeRoute: (data) =>
    fetchJson('/safe-routes/calculate', { method: 'POST', body: JSON.stringify(data) }),

  startRouteSession: (data) =>
    fetchJson('/safe-routes/sessions', { method: 'POST', body: JSON.stringify(data) }),

  getRouteSession: (id) => fetchJson(`/safe-routes/sessions/${id}`),

  updateRouteLocation: (id, data) =>
    fetchJson(`/safe-routes/sessions/${id}/location`, { method: 'PATCH', body: JSON.stringify(data) }),

  checkInRoute: (id, data) =>
    fetchJson(`/safe-routes/sessions/${id}/check-in`, { method: 'POST', body: JSON.stringify(data) }),

  triggerRouteEmergency: (id, data = {}) =>
    fetchJson(`/safe-routes/sessions/${id}/emergency`, { method: 'POST', body: JSON.stringify(data) }),

  recalculateRoute: (id, data = {}) =>
    fetchJson(`/safe-routes/sessions/${id}/recalculate`, { method: 'POST', body: JSON.stringify(data) }),

  finishRouteSession: (id, data = {}) =>
    fetchJson(`/safe-routes/sessions/${id}/finish`, { method: 'POST', body: JSON.stringify(data) }),

  cancelRouteSession: (id, data = {}) =>
    fetchJson(`/safe-routes/sessions/${id}/cancel`, { method: 'POST', body: JSON.stringify(data) }),

  createTrustedContact: (data) =>
    fetchJson('/safe-routes/trusted-contacts', { method: 'POST', body: JSON.stringify(data) }),

  getRouteAudit: (id) => fetchJson(`/safe-routes/sessions/${id}/audit`),
  getRouteHistory: (filters = {}) => fetchJson(`/safe-routes/history${buildQuery(filters)}`),
  getRouteSummary: (filters = {}) => fetchJson(`/safe-routes/summary${buildQuery(filters)}`)
};
