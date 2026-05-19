import { pool } from '../db/pool.js';

/**
 * Bitácora global del sistema (system_audit_logs).
 *
 * Cualquier módulo (postes, alertas, trayectos, diagnóstico, mantenimiento,
 * mapa, energía, notificaciones, sistema) debe usar createSystemAuditLog
 * para dejar registro de la acción realizada.
 *
 * Reglas:
 *  - No se borran ni editan registros históricos.
 *  - Si la acción fue automática, user_id puede ser NULL.
 *  - source describe el origen real: 'system', 'user', 'simulation',
 *    'sensor', 'camera', 'auto', etc.
 */

const VALID_SOURCES = new Set([
  'system', 'user', 'simulation', 'sensor', 'camera', 'auto'
]);

function normalizeSource(source) {
  if (!source) return 'system';
  const v = String(source).toLowerCase().trim();
  return VALID_SOURCES.has(v) ? v : 'system';
}

function toJsonbParam(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

/**
 * Inserta un registro en la bitácora. Funciona tanto con un cliente en
 * transacción (recomendado, para mantener atomicidad con la acción que se
 * está auditando) como sin client (usa el pool global).
 *
 * @param {object} payload  Datos del registro.
 * @param {object} [opts]
 * @param {object} [opts.client]  Cliente pg en transacción.
 */
export async function createSystemAuditLog(payload = {}, { client } = {}) {
  const {
    organization_id,
    user_id = null,
    module_name,
    action,
    entity_type,
    entity_id = null,
    pole_id = null,
    zone_id = null,
    event_id = null,
    route_session_id = null,
    maintenance_report_id = null,
    diagnostic_id = null,
    description,
    previous_data = null,
    new_data = null,
    metadata = null,
    source = 'system',
    ip_address = null
  } = payload;

  if (!organization_id) throw new Error('systemAudit.createSystemAuditLog requiere organization_id.');
  if (!module_name)    throw new Error('systemAudit.createSystemAuditLog requiere module_name.');
  if (!action)         throw new Error('systemAudit.createSystemAuditLog requiere action.');
  if (!entity_type)    throw new Error('systemAudit.createSystemAuditLog requiere entity_type.');
  if (!description)    throw new Error('systemAudit.createSystemAuditLog requiere description.');

  const runner = client || pool;
  const { rows } = await runner.query(
    `INSERT INTO system_audit_logs (
       organization_id, user_id, module_name, action, entity_type, entity_id,
       pole_id, zone_id, event_id, route_session_id, maintenance_report_id, diagnostic_id,
       description, previous_data, new_data, metadata, source, ip_address
     ) VALUES (
       $1, $2, $3, $4, $5, $6,
       $7, $8, $9, $10, $11, $12,
       $13, $14::jsonb, $15::jsonb, COALESCE($16::jsonb, '{}'::jsonb), $17, $18
     )
     RETURNING system_audit_log_id, created_at`,
    [
      organization_id,
      user_id,
      module_name,
      action,
      entity_type,
      entity_id,
      pole_id,
      zone_id,
      event_id,
      route_session_id,
      maintenance_report_id,
      diagnostic_id,
      description,
      toJsonbParam(previous_data),
      toJsonbParam(new_data),
      toJsonbParam(metadata),
      normalizeSource(source),
      ip_address
    ]
  );

  return rows[0];
}

/**
 * Helper para registrar acciones automáticas del sistema (user_id NULL,
 * source 'system' o el que se indique). Mantiene la firma simple para
 * controladores y servicios.
 */
export async function logAutoAction(payload = {}, opts = {}) {
  return createSystemAuditLog({
    user_id: null,
    source: payload.source || 'system',
    ...payload
  }, opts);
}
