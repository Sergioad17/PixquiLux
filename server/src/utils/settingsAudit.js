import { pool } from '../db/pool.js';
import { createSystemAuditLog } from './systemAudit.js';

/**
 * Trazabilidad del módulo Configuración.
 *
 * Toda acción sensible queda registrada en:
 *   - settings_audit_logs  (bitácora fina del apartado Configuración)
 *   - system_audit_logs    (bitácora global, módulo 'sistema')
 *
 * Reglas:
 *  - No se borran ni editan registros históricos.
 *  - Funciona dentro o fuera de transacción (pasar { client }).
 */

function toJsonbParam(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export async function createSettingsAuditLog(payload = {}, { client } = {}) {
  const {
    organization_id,
    user_id = null,
    setting_key = null,
    action,
    previous_data = null,
    new_data = null,
    description,
    // Para reflejar en la bitácora global:
    mirrorToSystem = true,
    entity_type = 'system',
    entity_id = null,
    ip_address = null,
    source = 'user'
  } = payload;

  if (!organization_id) throw new Error('settingsAudit requiere organization_id.');
  if (!action) throw new Error('settingsAudit requiere action.');
  if (!description) throw new Error('settingsAudit requiere description.');

  const runner = client || pool;

  const { rows } = await runner.query(
    `INSERT INTO settings_audit_logs (
       organization_id, user_id, setting_key, action,
       previous_data, new_data, description
     ) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7)
     RETURNING settings_audit_log_id, created_at`,
    [
      organization_id,
      user_id,
      setting_key,
      action,
      toJsonbParam(previous_data),
      toJsonbParam(new_data),
      description
    ]
  );

  if (mirrorToSystem) {
    await createSystemAuditLog({
      organization_id,
      user_id,
      module_name: 'configuracion',
      action,
      entity_type,
      entity_id,
      description,
      previous_data,
      new_data,
      metadata: { setting_key, settings_audit_log_id: rows[0]?.settings_audit_log_id },
      source,
      ip_address
    }, { client });
  }

  return rows[0];
}
