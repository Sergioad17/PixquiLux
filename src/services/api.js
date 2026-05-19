const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
const DEFAULT_TIMEOUT_MS = 10000;

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizePole(pole) {
  return {
    ...pole,
    latitude: toNumber(pole.latitude),
    longitude: toNumber(pole.longitude),
    x: toNumber(pole.x),
    y: toNumber(pole.y),
    lightIntensity: toNumber(pole.lightIntensity)
  };
}

function normalizeZone(zone) {
  return {
    ...zone,
    x: toNumber(zone.x),
    y: toNumber(zone.y),
    width: toNumber(zone.width),
    height: toNumber(zone.height)
  };
}

function normalizeInicio(payload) {
  return {
    ...payload,
    poles: Array.isArray(payload?.poles) ? payload.poles.map(normalizePole) : [],
    zones: Array.isArray(payload?.zones) ? payload.zones.map(normalizeZone) : []
  };
}

function normalizeMapa(payload) {
  return {
    ...payload,
    poles: Array.isArray(payload?.poles) ? payload.poles.map(normalizePole) : [],
    zones: Array.isArray(payload?.zones) ? payload.zones.map(normalizeZone) : []
  };
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Timeout al conectar con backend (${timeoutMs} ms).`);
    }
    throw new Error(`No se pudo conectar con backend en ${API_BASE}.`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  getInicio: async () => normalizeInicio(await request('/inicio')),
  getMapa: async () => normalizeMapa(await request('/mapa')),
  getAlerts: () => request('/alerts'),
  getPoles: () => request('/poles'),
  simulateEvent: (payload) => request('/mapa/simulate-event', { method: 'POST', body: JSON.stringify(payload) }),
  createMaintenance: (payload) => request('/mapa/maintenance-report', { method: 'POST', body: JSON.stringify(payload) }),
  updateAlertStatus: (id, status) => request(`/mapa/alerts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  calculateRoute: (payload) => request('/mapa/calculate-route', { method: 'POST', body: JSON.stringify(payload) })
};
