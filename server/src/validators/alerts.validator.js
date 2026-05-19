export function validateStatusUpdate(body) {
  const errors = [];
  if (!body.status_code) errors.push('status_code es obligatorio.');
  const needsNote = ['resolved', 'false_positive'];
  if (needsNote.includes(body.status_code) && !String(body.note || '').trim()) errors.push('La nota es obligatoria para resolver o falso positivo.');
  return { ok: errors.length === 0, errors };
}

export function validateSeverityUpdate(body) {
  const errors = [];
  if (!body.severity_code) errors.push('severity_code es obligatorio.');
  if (!String(body.reason || '').trim()) errors.push('reason es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateMaintenanceFromAlert(body) {
  const errors = [];
  if (!body.maintenance_report_type_code) errors.push('maintenance_report_type_code es obligatorio.');
  if (!body.title) errors.push('title es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateLightingCommand(body) {
  const errors = [];
  const val = Number(body.target_intensity_percent);
  if (!Number.isFinite(val) || val < 0 || val > 100) errors.push('target_intensity_percent debe estar entre 0 y 100.');
  if (!String(body.reason || '').trim()) errors.push('reason es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateSimulate(body) {
  const errors = [];
  if (!body.organization_id) errors.push('organization_id es obligatorio.');
  if (!body.event_code) errors.push('event_code es obligatorio.');
  if (!body.severity_code) errors.push('severity_code es obligatorio.');
  if (!body.description) errors.push('description es obligatoria.');
  return { ok: errors.length === 0, errors };
}
