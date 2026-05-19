const PREFERENCES = new Set(['safest', 'shortest', 'balanced']);
const CHECKIN_RESPONSES = new Set(['ok', 'need_help', 'route_changed', 'cancel']);
const CANCEL_REASONS = new Set([
  'no_longer_needed', 'destination_changed', 'route_error', 'other'
]);

export function validateCalculate(body) {
  const errors = [];
  if (!body?.organization_id) errors.push('organization_id es obligatorio.');
  if (!body?.origin_node_id) errors.push('origin_node_id es obligatorio.');
  if (!body?.destination_node_id) errors.push('destination_node_id es obligatorio.');
  if (body?.origin_node_id && body?.destination_node_id &&
      Number(body.origin_node_id) === Number(body.destination_node_id)) {
    errors.push('Origen y destino no pueden ser iguales.');
  }
  if (body?.preference && !PREFERENCES.has(body.preference)) {
    errors.push('preference debe ser safest, shortest o balanced.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateStartSession(body) {
  const errors = [];
  if (!body?.organization_id) errors.push('organization_id es obligatorio.');
  if (!body?.user_id) errors.push('user_id es obligatorio.');
  if (!body?.origin_node_id) errors.push('origin_node_id es obligatorio.');
  if (!body?.destination_node_id) errors.push('destination_node_id es obligatorio.');
  if (!Array.isArray(body?.path) || body.path.length < 2) {
    errors.push('path debe tener al menos origen y destino.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateLocationUpdate(body) {
  const errors = [];
  const lat = Number(body?.latitude);
  const lon = Number(body?.longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) errors.push('latitude inválida.');
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) errors.push('longitude inválida.');
  return { ok: errors.length === 0, errors };
}

export function validateCheckIn(body) {
  const errors = [];
  if (!body?.response || !CHECKIN_RESPONSES.has(body.response)) {
    errors.push('response debe ser ok | need_help | route_changed | cancel.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateCancel(body) {
  const errors = [];
  if (body?.reason && !CANCEL_REASONS.has(body.reason)) {
    errors.push('reason inválido.');
  }
  return { ok: errors.length === 0, errors };
}

export const constants = { PREFERENCES, CHECKIN_RESPONSES, CANCEL_REASONS };
