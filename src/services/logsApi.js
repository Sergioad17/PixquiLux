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

async function downloadFile(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : `bitacora_${Date.now()}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return { ok: true, filename };
}

export const logsApi = {
  getLogs: (filters = {}) => fetchJson(`/logs${buildQuery(filters)}`),
  getLogById: (id) => fetchJson(`/logs/${id}`),
  getLogsSummary: (filters = {}) => fetchJson(`/logs/summary${buildQuery(filters)}`),
  getEntityTimeline: ({ entity_type, entity_id, limit } = {}) =>
    fetchJson(`/logs/timeline${buildQuery({ entity_type, entity_id, limit })}`),
  createLog: (data) =>
    fetchJson(`/logs`, { method: 'POST', body: JSON.stringify(data) }),
  exportLogs: (filters = {}) =>
    downloadFile(`/logs/export${buildQuery(filters)}`)
};
