import { pool, withTransaction } from '../db/pool.js';
import { createSettingsAuditLog } from '../utils/settingsAudit.js';

/**
 * Servicio de Configuración general (system_settings) + organización +
 * auditoría de configuración (settings_audit_logs).
 *
 * Cada "setting" es una clave (p. ej. 'alerts.rules') con un valor JSONB.
 * El apartado Configuración del frontend agrupa varias claves por pestaña.
 */

const DEFAULT_ORG = 1;

function orgOf(filters = {}) {
  return Number(filters.organization_id) || DEFAULT_ORG;
}

export async function getSettings(filters = {}) {
  const organizationId = orgOf(filters);
  const params = [organizationId];
  let where = 'organization_id = $1';
  if (filters.setting_group) {
    params.push(String(filters.setting_group));
    where += ` AND setting_group = $${params.length}`;
  }
  const { rows } = await pool.query(
    `SELECT setting_id, organization_id, setting_key, setting_value,
            setting_group, description, is_active, updated_by_user_id,
            created_at, updated_at
       FROM system_settings
      WHERE ${where}
      ORDER BY setting_group, setting_key`,
    params
  );
  // Devolver como mapa por clave para que el frontend lo consuma directo.
  const byKey = {};
  for (const r of rows) byKey[r.setting_key] = r;
  return { rows, byKey };
}

export async function getSettingByKey(key, filters = {}) {
  const organizationId = orgOf(filters);
  const { rows } = await pool.query(
    `SELECT setting_id, organization_id, setting_key, setting_value,
            setting_group, description, is_active, updated_by_user_id,
            created_at, updated_at
       FROM system_settings
      WHERE organization_id = $1 AND setting_key = $2`,
    [organizationId, key]
  );
  return rows[0] || null;
}

/**
 * Crea o actualiza una clave de configuración (upsert) con trazabilidad.
 */
export async function updateSetting(key, body = {}, ctx = {}) {
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const userId = ctx.userId ?? body.updated_by_user_id ?? null;
  const value = body.setting_value;
  if (value === undefined) {
    const err = new Error('setting_value es obligatorio.');
    err.statusCode = 400;
    throw err;
  }

  return withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT setting_value, setting_group, description
         FROM system_settings
        WHERE organization_id = $1 AND setting_key = $2
        FOR UPDATE`,
      [organizationId, key]
    );
    const prev = existing.rows[0] || null;
    const settingGroup = body.setting_group || prev?.setting_group || key.split('.')[0] || 'general';
    const description = body.description ?? prev?.description ?? null;

    const { rows } = await client.query(
      `INSERT INTO system_settings
         (organization_id, setting_key, setting_value, setting_group, description, updated_by_user_id, updated_at)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6, now())
       ON CONFLICT (organization_id, setting_key)
       DO UPDATE SET setting_value = EXCLUDED.setting_value,
                     setting_group = EXCLUDED.setting_group,
                     description = COALESCE(EXCLUDED.description, system_settings.description),
                     updated_by_user_id = EXCLUDED.updated_by_user_id,
                     updated_at = now()
       RETURNING setting_id, setting_key, setting_value, setting_group, description, updated_at`,
      [organizationId, key, JSON.stringify(value), settingGroup, description, userId]
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: userId,
      setting_key: key,
      action: prev ? 'settings.update' : 'settings.create',
      previous_data: prev ? prev.setting_value : null,
      new_data: value,
      description: `${prev ? 'Actualizó' : 'Creó'} la configuración "${key}".`,
      ip_address: ctx.ipAddress || null
    }, { client });

    return rows[0];
  });
}

export async function getSettingsAudit(filters = {}) {
  const organizationId = orgOf(filters);
  const params = [organizationId];
  const where = ['sal.organization_id = $1'];

  if (filters.setting_key) {
    params.push(String(filters.setting_key));
    where.push(`sal.setting_key = $${params.length}`);
  }
  if (filters.action) {
    params.push(String(filters.action));
    where.push(`sal.action = $${params.length}`);
  }
  if (filters.user_id) {
    params.push(Number(filters.user_id));
    where.push(`sal.user_id = $${params.length}`);
  }
  if (filters.date_from) {
    params.push(filters.date_from);
    where.push(`sal.created_at >= $${params.length}`);
  }
  if (filters.date_to) {
    params.push(filters.date_to);
    where.push(`sal.created_at <= $${params.length}`);
  }

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.max(1, Math.min(500, Number(filters.limit) || 50));
  const offset = (page - 1) * limit;
  params.push(limit, offset);

  const rowsQuery = `
    SELECT sal.settings_audit_log_id, sal.organization_id, sal.user_id,
           u.full_name AS user_name, sal.setting_key, sal.action,
           sal.previous_data, sal.new_data, sal.description, sal.created_at
      FROM settings_audit_logs sal
      LEFT JOIN users u ON u.user_id = sal.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY sal.created_at DESC, sal.settings_audit_log_id DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`;

  const countQuery = `
    SELECT COUNT(*)::int AS total
      FROM settings_audit_logs sal
     WHERE ${where.join(' AND ')}`;

  const [rowsRes, countRes] = await Promise.all([
    pool.query(rowsQuery, params),
    pool.query(countQuery, params.slice(0, params.length - 2))
  ]);

  const total = countRes.rows[0]?.total ?? 0;
  return {
    rows: rowsRes.rows,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) }
  };
}

// ---------------- Simulación (solo entornos no productivos) ----------------

async function assertNonProduction(client, organizationId) {
  const { rows } = await client.query(
    `SELECT setting_value FROM system_settings
      WHERE organization_id = $1 AND setting_key = 'general.parameters'`,
    [organizationId]
  );
  const mode = rows[0]?.setting_value?.mode || 'simulacion';
  if (mode === 'produccion') {
    const err = new Error('Operación no permitida en modo producción.');
    err.statusCode = 403;
    throw err;
  }
  return mode;
}

/**
 * Restaura los postes simulados a estado normal (entornos de prueba).
 * No toca la bitácora real (system_audit_logs / settings_audit_logs).
 */
export async function resetDemo(body = {}, ctx = {}) {
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;

  return withTransaction(async (client) => {
    await assertNonProduction(client, organizationId);
    const reset = await client.query(
      `UPDATE pix_poles
          SET status = 'active', light_intensity = 70,
              risk_level = 'bajo', updated_at = NOW()
        WHERE is_simulated = true
        RETURNING id`
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: actorId,
      setting_key: 'simulation.config',
      action: 'settings.simulation.reset_demo',
      previous_data: null,
      new_data: { reset_poles: reset.rowCount },
      description: `Restauró ${reset.rowCount} postes simulados a estado normal.`,
      ip_address: ctx.ipAddress || null
    }, { client });

    return { reset_poles: reset.rowCount };
  });
}

/**
 * Limpia los eventos/alertas generados por postes simulados.
 * Nunca borra la bitácora real.
 */
export async function clearSimulatedEvents(body = {}, ctx = {}) {
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;

  return withTransaction(async (client) => {
    await assertNonProduction(client, organizationId);
    const del = await client.query(
      `DELETE FROM pix_alerts
        WHERE pole_id IN (SELECT id FROM pix_poles WHERE is_simulated = true)
        RETURNING alert_code`
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: actorId,
      setting_key: 'simulation.config',
      action: 'settings.simulation.clear_events',
      previous_data: null,
      new_data: { cleared_alerts: del.rowCount },
      description: `Limpió ${del.rowCount} alertas de eventos simulados.`,
      ip_address: ctx.ipAddress || null
    }, { client });

    return { cleared_alerts: del.rowCount };
  });
}

// ---------------- Organización ----------------

export async function getOrganization(filters = {}) {
  const organizationId = orgOf(filters);
  const { rows } = await pool.query(
    `SELECT organization_id, organization_name, organization_type,
            contact_email, contact_phone, created_at, updated_at
       FROM organizations
      WHERE organization_id = $1`,
    [organizationId]
  );
  return rows[0] || null;
}

const ORG_TYPES = new Set(['municipio', 'institucion', 'empresa', 'prototipo']);

export async function updateOrganization(body = {}, ctx = {}) {
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const userId = ctx.userId ?? body.updated_by_user_id ?? null;

  if (body.organization_type && !ORG_TYPES.has(String(body.organization_type))) {
    const err = new Error(`organization_type inválido. Permitidos: ${[...ORG_TYPES].join(', ')}.`);
    err.statusCode = 400;
    throw err;
  }

  return withTransaction(async (client) => {
    const before = await client.query(
      `SELECT organization_name, organization_type, contact_email, contact_phone
         FROM organizations WHERE organization_id = $1 FOR UPDATE`,
      [organizationId]
    );
    if (!before.rowCount) {
      const err = new Error('Organización no encontrada.');
      err.statusCode = 404;
      throw err;
    }
    const prev = before.rows[0];

    const { rows } = await client.query(
      `UPDATE organizations
          SET organization_name = COALESCE($2, organization_name),
              organization_type = COALESCE($3, organization_type),
              contact_email     = COALESCE($4, contact_email),
              contact_phone     = COALESCE($5, contact_phone),
              updated_at = now()
        WHERE organization_id = $1
        RETURNING organization_id, organization_name, organization_type,
                  contact_email, contact_phone, updated_at`,
      [
        organizationId,
        body.organization_name ?? null,
        body.organization_type ?? null,
        body.contact_email ?? null,
        body.contact_phone ?? null
      ]
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: userId,
      setting_key: 'organization',
      action: 'settings.organization.update',
      previous_data: prev,
      new_data: rows[0],
      description: 'Actualizó los datos de la organización.',
      ip_address: ctx.ipAddress || null
    }, { client });

    return rows[0];
  });
}
