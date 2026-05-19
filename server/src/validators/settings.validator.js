/**
 * Validaciones del módulo Configuración.
 * Reglas duras: no contraseñas manuales, valores en rango, estados válidos.
 */

const USER_STATUSES = ['active', 'inactive', 'blocked'];

function isPlainObject(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}

export function validateUpdateSetting(key, body = {}) {
  const errors = [];
  if (!key || !String(key).trim()) errors.push('setting_key es obligatorio.');
  if (body.setting_value === undefined) errors.push('setting_value es obligatorio.');

  if ('password' in body || 'password_hash' in body) {
    errors.push('No se permiten contraseñas manuales en la configuración.');
  }

  // Validación de rangos para reglas numéricas conocidas.
  const v = body.setting_value;
  if (key === 'alerts.rules' && isPlainObject(v)) {
    for (const f of ['riskLow', 'riskMedium', 'riskHigh', 'riskCritical']) {
      if (v[f] !== undefined && (Number(v[f]) < 0 || Number(v[f]) > 100)) {
        errors.push(`${f} debe estar entre 0 y 100.`);
      }
    }
  }
  if (key === 'energy.config' && isPlainObject(v)) {
    for (const f of ['savingIntensity', 'motionIntensity', 'safeRouteIntensity', 'emergencyIntensity']) {
      if (v[f] !== undefined && (Number(v[f]) < 0 || Number(v[f]) > 100)) {
        errors.push(`${f} debe estar entre 0 y 100 (%).`);
      }
    }
  }
  if (key === 'auth.google' && isPlainObject(v)) {
    if (v.enabled === false) {
      errors.push('No se puede deshabilitar Google Login: es el único método de acceso seguro.');
    }
  }

  return { ok: errors.length === 0, errors };
}

export function validateUserStatus(body = {}) {
  const errors = [];
  if (!USER_STATUSES.includes(String(body.status_code || ''))) {
    errors.push(`status_code debe ser uno de: ${USER_STATUSES.join(', ')}.`);
  }
  return { ok: errors.length === 0, errors };
}

export function validateUserUpdate(body = {}) {
  const errors = [];
  for (const forbidden of ['password', 'password_hash', 'google_subject', 'google_email_verified']) {
    if (forbidden in body) errors.push(`Campo no editable: ${forbidden}.`);
  }
  if ('full_name' in body && !String(body.full_name || '').trim()) {
    errors.push('full_name no puede quedar vacío.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateUserRoles(body = {}) {
  const errors = [];
  if (!Array.isArray(body.role_codes)) errors.push('role_codes debe ser un arreglo.');
  return { ok: errors.length === 0, errors };
}

export function validateRolePermissions(body = {}) {
  const errors = [];
  if (!isPlainObject(body.permissions)) errors.push('permissions debe ser un objeto { codigo: boolean }.');
  return { ok: errors.length === 0, errors };
}

export function validateCatalogUpdate(body = {}) {
  const errors = [];
  if (!String(body.name || '').trim()) errors.push('name es obligatorio.');
  return { ok: errors.length === 0, errors };
}

export function validateOrganization(body = {}) {
  const errors = [];
  const types = ['municipio', 'institucion', 'empresa', 'prototipo'];
  if (body.organization_type && !types.includes(String(body.organization_type))) {
    errors.push(`organization_type debe ser uno de: ${types.join(', ')}.`);
  }
  if ('organization_name' in body && !String(body.organization_name || '').trim()) {
    errors.push('organization_name no puede quedar vacío.');
  }
  return { ok: errors.length === 0, errors };
}
