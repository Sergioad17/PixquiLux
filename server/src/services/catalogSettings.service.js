import { pool, withTransaction } from '../db/pool.js';
import { createSettingsAuditLog } from '../utils/settingsAudit.js';

/**
 * Catálogos básicos del sistema (solo consulta y edición de nombre).
 *
 * Reglas:
 *  - No se permite eliminar catálogos (podrían estar usados por registros
 *    históricos): este servicio NO expone delete.
 *  - Solo se permite renombrar el nombre visible; el código es estable.
 *  - Todo cambio queda en settings_audit_logs / system_audit_logs.
 */

const DEFAULT_ORG = 1;

// Registro de catálogos soportados: clave pública -> metadatos de tabla.
const CATALOGS = {
  pole_statuses:            { table: 'pole_statuses',            id: 'pole_status_id',            code: 'status_code', name: 'status_name', label: 'Estados de poste' },
  pole_models:              { table: 'pole_models',              id: 'pole_model_id',             code: 'model_code',  name: 'model_name',  label: 'Modelos de poste' },
  device_types:             { table: 'device_types',             id: 'device_type_id',            code: 'type_code',   name: 'type_name',   label: 'Tipos de dispositivo' },
  device_statuses:          { table: 'device_statuses',          id: 'device_status_id',          code: 'status_code', name: 'status_name', label: 'Estados de dispositivo' },
  event_types:              { table: 'event_types',              id: 'event_type_id',             code: 'event_code',  name: 'event_name',  label: 'Tipos de evento' },
  event_severities:         { table: 'event_severities',         id: 'severity_id',               code: 'severity_code', name: 'severity_name', label: 'Severidades' },
  event_statuses:           { table: 'event_statuses',           id: 'event_status_id',           code: 'status_code', name: 'status_name', label: 'Estados de evento' },
  maintenance_report_types: { table: 'maintenance_report_types', id: 'maintenance_report_type_id', code: 'type_code',  name: 'type_name',   label: 'Tipos de mantenimiento' },
  maintenance_statuses:     { table: 'maintenance_statuses',     id: 'maintenance_status_id',     code: 'status_code', name: 'status_name', label: 'Estados de mantenimiento' },
  route_session_statuses:   { table: 'route_session_statuses',   id: 'route_session_status_id',   code: 'status_code', name: 'status_name', label: 'Estados de trayecto' },
  notification_channels:    { table: 'notification_channels',    id: 'notification_channel_id',   code: 'channel_code', name: 'channel_name', label: 'Canales de notificación' }
};

export function getCatalogRegistry() {
  return Object.entries(CATALOGS).map(([key, c]) => ({ key, label: c.label }));
}

export async function getCatalogs(filters = {}) {
  const only = filters.catalog && CATALOGS[filters.catalog]
    ? { [filters.catalog]: CATALOGS[filters.catalog] }
    : CATALOGS;

  const out = {};
  for (const [key, c] of Object.entries(only)) {
    const { rows } = await pool.query(
      `SELECT ${c.id} AS id, ${c.code} AS code, ${c.name} AS name
         FROM ${c.table} ORDER BY ${c.id}`
    );
    out[key] = { label: c.label, items: rows };
  }
  return out;
}

export async function updateCatalogItem(catalog, id, body = {}, ctx = {}) {
  const meta = CATALOGS[catalog];
  if (!meta) {
    const err = new Error(`Catálogo no soportado: ${catalog}.`);
    err.statusCode = 400;
    throw err;
  }
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;
  const newName = String(body.name ?? '').trim();
  if (!newName) {
    const err = new Error('name es obligatorio.');
    err.statusCode = 400;
    throw err;
  }

  return withTransaction(async (client) => {
    const before = await client.query(
      `SELECT ${meta.id} AS id, ${meta.code} AS code, ${meta.name} AS name
         FROM ${meta.table} WHERE ${meta.id} = $1 FOR UPDATE`,
      [Number(id)]
    );
    if (!before.rowCount) {
      const err = new Error('Elemento de catálogo no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = before.rows[0];

    const { rows } = await client.query(
      `UPDATE ${meta.table} SET ${meta.name} = $2 WHERE ${meta.id} = $1
       RETURNING ${meta.id} AS id, ${meta.code} AS code, ${meta.name} AS name`,
      [Number(id), newName]
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: actorId,
      setting_key: `catalog.${catalog}`,
      action: 'settings.catalog.update',
      previous_data: prev,
      new_data: rows[0],
      description: `Renombró el catálogo ${meta.label}: "${prev.name}" → "${newName}".`,
      ip_address: ctx.ipAddress || null
    }, { client });

    return rows[0];
  });
}
