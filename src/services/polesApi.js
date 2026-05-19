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
    if (e.name === 'AbortError') {
      throw new Error(`Timeout al conectar con backend (${TIMEOUT_MS} ms).`);
    }
    if (e instanceof TypeError) {
      throw new Error(`No se pudo conectar con backend en ${API_BASE}.`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function buildQuery(params = {}) {
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') usp.set(k, v);
  });
  const q = usp.toString();
  return q ? `?${q}` : '';
}

export const polesApi = {
  getCatalogs: () => fetchJson(`/poles/catalogs`),

  getPoles: (filters = {}) => fetchJson(`/poles${buildQuery(filters)}`),

  getPoleById: (id) => fetchJson(`/poles/${id}`),

  createPole: (data) =>
    fetchJson(`/poles`, { method: 'POST', body: JSON.stringify(data) }),

  updatePole: (id, data) =>
    fetchJson(`/poles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  updatePoleStatus: (id, data) =>
    fetchJson(`/poles/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  updatePoleCurrentState: (id, data) =>
    fetchJson(`/poles/${id}/current-state`, { method: 'PATCH', body: JSON.stringify(data) }),

  deletePole: (id, reason) =>
    fetchJson(`/poles/${id}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),

  getPoleEvents: (id) => fetchJson(`/poles/${id}/events`),
  getPoleMaintenance: (id) => fetchJson(`/poles/${id}/maintenance`),
  createPoleMaintenance: (id, data) =>
    fetchJson(`/poles/${id}/maintenance`, { method: 'POST', body: JSON.stringify(data) }),
  getPoleTelemetry: (id) => fetchJson(`/poles/${id}/telemetry`),
  getPoleAudit: (id) => fetchJson(`/poles/${id}/audit`),

  simulatePoleEvent: (id, simulationData) =>
    fetchJson(`/poles/${id}/simulate`, {
      method: 'POST',
      body: JSON.stringify(simulationData)
    })
};
