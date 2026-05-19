const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

async function fetchJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const text = await res.text();
  let payload = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (_error) {
      throw new Error(`Respuesta no JSON en ${path}. Verifica proxy/API base.`);
    }
  }
  if (!res.ok) throw new Error(payload?.error || payload?.message || `HTTP ${res.status}`);
  return payload;
}

export const diagnosticsApi = {
  list: (query = '') => fetchJson(`/diagnostics${query}`),
  summary: (organizationId = 1) => fetchJson(`/diagnostics/summary?organization_id=${organizationId}`),
  run: (organizationId = 1, modelMode = 'rules_based') =>
    fetchJson('/diagnostics/run', { method: 'POST', body: JSON.stringify({ organization_id: organizationId, model_mode: modelMode }) }),
  routeImpact: (organizationId = 1) => fetchJson(`/diagnostics/route-impact?organization_id=${organizationId}`),
  mapImpact: (organizationId = 1) => fetchJson(`/diagnostics/map-impact?organization_id=${organizationId}`),
  byPole: (poleId) => fetchJson(`/diagnostics/pole/${poleId}`),
  byZone: (zoneId) => fetchJson(`/diagnostics/zone/${zoneId}`),
  byEvent: (eventId) => fetchJson(`/diagnostics/event/${eventId}`),
  updateStatus: (id, status) => fetchJson(`/diagnostics/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  apply: (id, payload = {}) => fetchJson(`/diagnostics/${id}/apply`, { method: 'POST', body: JSON.stringify(payload) }),
  audit: (id) => fetchJson(`/diagnostics/${id}/audit`),
  modelStatus: () => fetchJson('/predictive-risk/model-status'),
  trainModel: (samples) => fetchJson('/predictive-risk/train', {
    method: 'POST',
    body: JSON.stringify({ samples })
  }),
  evaluateRisk: (context, modelMode = 'rules_based') => fetchJson('/predictive-risk/evaluate', {
    method: 'POST', body: JSON.stringify({ context, model_mode: modelMode })
  })
};
