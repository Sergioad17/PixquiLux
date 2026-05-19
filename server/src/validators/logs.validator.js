const VALID_SOURCES = ['system', 'user', 'simulation', 'sensor', 'camera', 'auto'];

const VALID_MODULES = [
  'inicio', 'mapa', 'postes', 'alertas', 'trayecto_seguro',
  'diagnostico', 'mantenimiento', 'energia', 'sistema', 'notificaciones'
];

const VALID_ENTITY_TYPES = [
  'pole', 'zone', 'system_event', 'route_session',
  'maintenance_report', 'diagnostic', 'notification', 'system'
];

export function validateCreateLog(body = {}) {
  const errors = [];
  if (!body.organization_id) errors.push('organization_id es obligatorio.');
  if (!body.module_name)     errors.push('module_name es obligatorio.');
  if (!body.action)          errors.push('action es obligatorio.');
  if (!body.entity_type)     errors.push('entity_type es obligatorio.');
  if (!String(body.description || '').trim()) errors.push('description es obligatoria.');

  if (body.source && !VALID_SOURCES.includes(String(body.source).toLowerCase())) {
    errors.push(`source inválido. Permitidos: ${VALID_SOURCES.join(', ')}.`);
  }
  if (body.module_name && !VALID_MODULES.includes(String(body.module_name).toLowerCase())) {
    errors.push(`module_name inválido. Permitidos: ${VALID_MODULES.join(', ')}.`);
  }
  if (body.entity_type && !VALID_ENTITY_TYPES.includes(String(body.entity_type).toLowerCase())) {
    errors.push(`entity_type inválido. Permitidos: ${VALID_ENTITY_TYPES.join(', ')}.`);
  }

  return { ok: errors.length === 0, errors };
}

export function validateTimelineQuery(query = {}) {
  const errors = [];
  if (!query.entity_type) errors.push('entity_type es obligatorio.');
  if (!query.entity_id)   errors.push('entity_id es obligatorio.');
  if (query.entity_type && !VALID_ENTITY_TYPES.includes(String(query.entity_type).toLowerCase())) {
    errors.push(`entity_type inválido. Permitidos: ${VALID_ENTITY_TYPES.join(', ')}.`);
  }
  if (query.entity_id && !Number.isFinite(Number(query.entity_id))) {
    errors.push('entity_id debe ser numérico.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateExportQuery(query = {}) {
  const errors = [];
  const format = String(query.format || 'csv').toLowerCase();
  if (!['csv', 'json'].includes(format)) errors.push('format debe ser csv o json.');
  return { ok: errors.length === 0, errors, format };
}

export const VALIDATOR_CONSTANTS = {
  VALID_SOURCES,
  VALID_MODULES,
  VALID_ENTITY_TYPES
};
