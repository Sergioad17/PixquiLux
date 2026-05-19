import { pool, withTransaction } from '../db/pool.js';
import { createSettingsAuditLog } from '../utils/settingsAudit.js';
import { PERMISSION_GROUPS, mergeMatrix, diffFromBase } from '../utils/permissions.js';

/**
 * Roles y matriz de permisos del apartado Configuración.
 *
 * Los roles viven en la tabla `roles`. La matriz de permisos efectiva =
 * matriz base (utils/permissions.js) ∪ overrides guardados en
 * system_settings (clave 'roles.permissions').
 */

const DEFAULT_ORG = 1;
const PERMISSIONS_KEY = 'roles.permissions';

export async function listRoles() {
  const { rows } = await pool.query(
    `SELECT r.role_id, r.role_code, r.role_name,
            COUNT(ur.user_id)::int AS user_count
       FROM roles r
       LEFT JOIN user_roles ur ON ur.role_id = r.role_id
      GROUP BY r.role_id, r.role_code, r.role_name
      ORDER BY r.role_id`
  );
  return { rows };
}

async function readOverrides(client, organizationId) {
  const runner = client || pool;
  const { rows } = await runner.query(
    `SELECT setting_value FROM system_settings
      WHERE organization_id = $1 AND setting_key = $2`,
    [organizationId, PERMISSIONS_KEY]
  );
  const val = rows[0]?.setting_value;
  return (val && typeof val === 'object') ? val : {};
}

/**
 * Devuelve la matriz efectiva + la definición de permisos para que el
 * frontend pinte la PermissionMatrix.
 */
export async function getPermissionMatrix(filters = {}) {
  const organizationId = Number(filters.organization_id) || DEFAULT_ORG;
  const overrides = await readOverrides(null, organizationId);
  const matrix = mergeMatrix(overrides);
  const { rows: roles } = await pool.query(
    `SELECT role_id, role_code, role_name FROM roles ORDER BY role_id`
  );
  return { groups: PERMISSION_GROUPS, roles, matrix };
}

/**
 * Actualiza los permisos de un rol. body.permissions = { permCode: bool }.
 * Persiste solo el diff respecto a la matriz base.
 */
export async function updateRolePermissions(roleId, body = {}, ctx = {}) {
  const organizationId = Number(body.organization_id) || DEFAULT_ORG;
  const actorId = ctx.userId ?? body.updated_by_user_id ?? null;

  return withTransaction(async (client) => {
    const roleRes = await client.query(
      `SELECT role_id, role_code, role_name FROM roles WHERE role_id = $1`,
      [Number(roleId)]
    );
    if (!roleRes.rowCount) {
      const err = new Error('Rol no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const role = roleRes.rows[0];

    const overrides = await readOverrides(client, organizationId);
    const prevMatrix = mergeMatrix(overrides);

    const fullMatrix = { ...prevMatrix };
    fullMatrix[role.role_code] = {
      ...(prevMatrix[role.role_code] || {}),
      ...(body.permissions || {})
    };

    const newOverrides = diffFromBase(fullMatrix);

    const existing = await client.query(
      `SELECT setting_value FROM system_settings
        WHERE organization_id = $1 AND setting_key = $2 FOR UPDATE`,
      [organizationId, PERMISSIONS_KEY]
    );

    await client.query(
      `INSERT INTO system_settings
         (organization_id, setting_key, setting_value, setting_group, description, updated_by_user_id, updated_at)
       VALUES ($1,$2,$3::jsonb,'roles','Matriz de permisos por rol (overrides sobre la matriz base)',$4, now())
       ON CONFLICT (organization_id, setting_key)
       DO UPDATE SET setting_value = EXCLUDED.setting_value,
                     updated_by_user_id = EXCLUDED.updated_by_user_id,
                     updated_at = now()`,
      [organizationId, PERMISSIONS_KEY, JSON.stringify(newOverrides), actorId]
    );

    await createSettingsAuditLog({
      organization_id: organizationId,
      user_id: actorId,
      setting_key: PERMISSIONS_KEY,
      action: 'settings.role.permissions',
      previous_data: { role: role.role_code, permissions: prevMatrix[role.role_code] || {} },
      new_data: { role: role.role_code, permissions: fullMatrix[role.role_code] },
      description: `Actualizó los permisos del rol "${role.role_name}".`,
      ip_address: ctx.ipAddress || null
    }, { client });

    return { role_id: role.role_id, role_code: role.role_code, matrix: mergeMatrix(newOverrides) };
  });
}
