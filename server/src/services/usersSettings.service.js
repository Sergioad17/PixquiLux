import { pool, withTransaction } from '../db/pool.js';
import { createSettingsAuditLog } from '../utils/settingsAudit.js';

/**
 * Administración de usuarios del apartado Configuración.
 *
 * Reglas duras (PixquiLux usa Google OAuth, sin contraseñas):
 *  - Nunca se crea un usuario con contraseña ni password_hash.
 *  - No se permite borrado físico: solo baja lógica (deleted_at).
 *  - google_subject y google_email_verified son de solo lectura aquí.
 */

const DEFAULT_ORG = 1;

const USER_SELECT = `
  SELECT u.user_id, u.organization_id, u.full_name, u.email, u.phone,
         u.google_subject, u.google_email_verified, u.google_picture_url,
         u.last_login_at, u.user_status_id, us.status_code, us.status_name,
         u.created_at, u.updated_at, u.deleted_at,
         COALESCE(
           json_agg(json_build_object('role_id', r.role_id, 'role_code', r.role_code, 'role_name', r.role_name))
           FILTER (WHERE r.role_id IS NOT NULL), '[]'
         ) AS roles
    FROM users u
    JOIN user_statuses us ON us.user_status_id = u.user_status_id
    LEFT JOIN user_roles ur ON ur.user_id = u.user_id
    LEFT JOIN roles r ON r.role_id = ur.role_id
`;

const USER_GROUP_BY = `
  GROUP BY u.user_id, us.status_code, us.status_name
`;

export async function listUsers(filters = {}) {
  const organizationId = Number(filters.organization_id) || DEFAULT_ORG;
  const params = [organizationId];
  const where = ['u.organization_id = $1', 'u.deleted_at IS NULL'];

  if (filters.search) {
    params.push(`%${String(filters.search).toLowerCase()}%`);
    const i = `$${params.length}`;
    where.push(`(LOWER(u.full_name) LIKE ${i} OR LOWER(u.email::text) LIKE ${i})`);
  }
  if (filters.status_code) {
    params.push(String(filters.status_code));
    where.push(`us.status_code = $${params.length}`);
  }
  if (filters.role_code) {
    params.push(String(filters.role_code));
    where.push(`u.user_id IN (
      SELECT ur2.user_id FROM user_roles ur2
      JOIN roles r2 ON r2.role_id = ur2.role_id
      WHERE r2.role_code = $${params.length})`);
  }

  const { rows } = await pool.query(
    `${USER_SELECT} WHERE ${where.join(' AND ')} ${USER_GROUP_BY}
     ORDER BY u.created_at DESC`,
    params
  );
  return { rows };
}

export async function getUserById(id, filters = {}) {
  const organizationId = Number(filters.organization_id) || DEFAULT_ORG;
  const { rows } = await pool.query(
    `${USER_SELECT} WHERE u.user_id = $1 AND u.organization_id = $2 ${USER_GROUP_BY}`,
    [Number(id), organizationId]
  );
  return rows[0] || null;
}

/**
 * Actualiza datos editables del usuario. NUNCA toca google_subject,
 * google_email_verified ni introduce contraseñas.
 */
export async function updateUser(id, body = {}, ctx = {}) {
  const userId = Number(id);
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;

  for (const forbidden of ['password', 'password_hash', 'google_subject', 'google_email_verified']) {
    if (forbidden in body) {
      const err = new Error(`Campo no editable: ${forbidden}.`);
      err.statusCode = 400;
      throw err;
    }
  }

  return withTransaction(async (client) => {
    const before = await client.query(
      `SELECT user_id, organization_id, full_name, phone, email
         FROM users WHERE user_id = $1 AND deleted_at IS NULL FOR UPDATE`,
      [userId]
    );
    if (!before.rowCount) {
      const err = new Error('Usuario no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = before.rows[0];

    const { rows } = await client.query(
      `UPDATE users
          SET full_name = COALESCE($2, full_name),
              phone     = COALESCE($3, phone),
              updated_at = now()
        WHERE user_id = $1
        RETURNING user_id, full_name, phone, email`,
      [userId, body.full_name ?? null, body.phone ?? null]
    );

    await createSettingsAuditLog({
      organization_id: prev.organization_id,
      user_id: actorId,
      setting_key: 'users',
      action: 'settings.user.update',
      previous_data: prev,
      new_data: rows[0],
      description: `Actualizó datos del usuario "${prev.full_name}".`,
      entity_type: 'system',
      entity_id: userId,
      ip_address: ctx.ipAddress || null
    }, { client });

    return rows[0];
  });
}

/**
 * Cambia el estado del usuario: active | inactive | blocked.
 * No hay borrado físico; "blocked" es la baja lógica de acceso.
 */
export async function updateUserStatus(id, body = {}, ctx = {}) {
  const userId = Number(id);
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;
  const statusCode = String(body.status_code || '').trim();
  if (!['active', 'inactive', 'blocked'].includes(statusCode)) {
    const err = new Error('status_code debe ser active, inactive o blocked.');
    err.statusCode = 400;
    throw err;
  }

  return withTransaction(async (client) => {
    const before = await client.query(
      `SELECT u.user_id, u.organization_id, u.full_name, us.status_code
         FROM users u JOIN user_statuses us ON us.user_status_id = u.user_status_id
        WHERE u.user_id = $1 AND u.deleted_at IS NULL FOR UPDATE`,
      [userId]
    );
    if (!before.rowCount) {
      const err = new Error('Usuario no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = before.rows[0];

    const statusRow = await client.query(
      `SELECT user_status_id FROM user_statuses WHERE status_code = $1`,
      [statusCode]
    );
    if (!statusRow.rowCount) {
      const err = new Error('Estado no encontrado en el catálogo.');
      err.statusCode = 400;
      throw err;
    }

    const { rows } = await client.query(
      `UPDATE users SET user_status_id = $2, updated_at = now()
        WHERE user_id = $1
        RETURNING user_id, user_status_id`,
      [userId, statusRow.rows[0].user_status_id]
    );

    await createSettingsAuditLog({
      organization_id: prev.organization_id,
      user_id: actorId,
      setting_key: 'users',
      action: 'settings.user.status',
      previous_data: { status_code: prev.status_code },
      new_data: { status_code: statusCode, note: body.note || null },
      description: `Cambió el estado del usuario "${prev.full_name}" de ${prev.status_code} a ${statusCode}.`,
      entity_type: 'system',
      entity_id: userId,
      ip_address: ctx.ipAddress || null
    }, { client });

    return { ...rows[0], status_code: statusCode };
  });
}

export async function updateUserRoles(id, body = {}, ctx = {}) {
  const userId = Number(id);
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;
  const roleCodes = Array.isArray(body.role_codes) ? body.role_codes : [];

  return withTransaction(async (client) => {
    const before = await client.query(
      `SELECT u.organization_id, u.full_name,
              COALESCE(array_agg(r.role_code) FILTER (WHERE r.role_code IS NOT NULL), '{}') AS role_codes
         FROM users u
         LEFT JOIN user_roles ur ON ur.user_id = u.user_id
         LEFT JOIN roles r ON r.role_id = ur.role_id
        WHERE u.user_id = $1 AND u.deleted_at IS NULL
        GROUP BY u.organization_id, u.full_name`,
      [userId]
    );
    if (!before.rowCount) {
      const err = new Error('Usuario no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = before.rows[0];

    const rolesRes = await client.query(
      `SELECT role_id, role_code FROM roles WHERE role_code = ANY($1::text[])`,
      [roleCodes]
    );

    await client.query(`DELETE FROM user_roles WHERE user_id = $1`, [userId]);
    for (const role of rolesRes.rows) {
      await client.query(
        `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [userId, role.role_id]
      );
    }

    await createSettingsAuditLog({
      organization_id: prev.organization_id,
      user_id: actorId,
      setting_key: 'users',
      action: 'settings.user.roles',
      previous_data: { role_codes: prev.role_codes },
      new_data: { role_codes: rolesRes.rows.map((r) => r.role_code) },
      description: `Actualizó los roles del usuario "${prev.full_name}".`,
      entity_type: 'system',
      entity_id: userId,
      ip_address: ctx.ipAddress || null
    }, { client });

    return { user_id: userId, role_codes: rolesRes.rows.map((r) => r.role_code) };
  });
}
