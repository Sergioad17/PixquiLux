const ALLOWED_STATUSES = ['pending', 'in_review', 'assigned', 'in_progress', 'completed', 'closed', 'cancelled'];
const ALLOWED_SOURCES  = ['manual', 'alerta', 'diagnostico', 'sensor', 'camara', 'sistema', 'simulacion'];

export function validateCreate(body) {
  const errors = [];
  if (!body.organization_id) errors.push('organization_id es obligatorio.');
  if (!body.maintenance_report_type_code) errors.push('maintenance_report_type_code es obligatorio.');
  const priority = Number(body.priority);
  if (!Number.isFinite(priority) || priority < 1 || priority > 5) errors.push('priority debe estar entre 1 y 5.');
  if (!body.pole_id && !body.zone_id) errors.push('Debe indicarse pole_id o zone_id.');
  if (!String(body.description || '').trim() && !String(body.title || '').trim()) {
    errors.push('La descripción o el título son obligatorios.');
  }
  if (body.status_code && !ALLOWED_STATUSES.includes(body.status_code)) {
    errors.push('status_code inicial inválido.');
  }
  if (body.source && !ALLOWED_SOURCES.includes(body.source)) {
    errors.push('source inválido.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateUpdate(body) {
  const errors = [];
  if (body.priority !== undefined) {
    const priority = Number(body.priority);
    if (!Number.isFinite(priority) || priority < 1 || priority > 5) errors.push('priority debe estar entre 1 y 5.');
  }
  if (body.status_code && !ALLOWED_STATUSES.includes(body.status_code)) {
    errors.push('status_code inválido.');
  }
  if (body.source && !ALLOWED_SOURCES.includes(body.source)) {
    errors.push('source inválido.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateStatusChange(body) {
  const errors = [];
  if (!body.status_code) errors.push('status_code es obligatorio.');
  else if (!ALLOWED_STATUSES.includes(body.status_code)) errors.push('status_code inválido.');

  const status = body.status_code;
  const note = String(body.note || '').trim();
  const action = String(body.action_taken || '').trim();

  if (status === 'completed' && !action) errors.push('Para marcar atendido se requiere indicar la acción realizada.');
  if (status === 'completed' && !note) errors.push('Para marcar atendido la nota es obligatoria.');
  if (status === 'closed' && !note) errors.push('Para cerrar el reporte la nota de cierre es obligatoria.');
  if (status === 'cancelled' && !note) errors.push('Para cancelar se requiere indicar el motivo.');

  return { ok: errors.length === 0, errors };
}

export function validateAssign(body) {
  const errors = [];
  if (!body.assigned_to_user_id) errors.push('assigned_to_user_id es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateWorkOrder(body) {
  const errors = [];
  if (!body.assigned_to_user_id) errors.push('assigned_to_user_id es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateClose(body) {
  const errors = [];
  if (!String(body.note || '').trim()) errors.push('La nota de cierre es obligatoria.');
  return { ok: errors.length === 0, errors };
}

export function validateCancel(body) {
  const errors = [];
  if (!String(body.reason || '').trim()) errors.push('El motivo de cancelación es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateFromAlert(body) {
  const errors = [];
  if (!body.maintenance_report_type_code) errors.push('maintenance_report_type_code es obligatorio.');
  const priority = Number(body.priority);
  if (priority && (priority < 1 || priority > 5)) errors.push('priority debe estar entre 1 y 5.');
  return { ok: errors.length === 0, errors };
}

export function validateFromDiagnostic(body) {
  const errors = [];
  if (!body.maintenance_report_type_code) errors.push('maintenance_report_type_code es obligatorio.');
  const priority = Number(body.priority);
  if (priority && (priority < 1 || priority > 5)) errors.push('priority debe estar entre 1 y 5.');
  return { ok: errors.length === 0, errors };
}
