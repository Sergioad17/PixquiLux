import { createSystemAuditLog } from './systemAudit.js';

/**
 * Trazabilidad de postes (pole_audit_logs).
 * Todas las funciones reciben un client de pg (en transacción) para mantener atomicidad.
 */

export async function logPoleAction(client, {
  poleId,
  userId = null,
  ipAddress = null,
  action,
  previousData = null,
  newData = null,
  description = null
}) {
  if (!poleId || !action) {
    throw new Error('audit.logPoleAction requiere poleId y action.');
  }
  const result = await client.query(
    `INSERT INTO pole_audit_logs (pole_id, user_id, action, previous_data, new_data, description)
     VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
     RETURNING pole_audit_log_id, created_at`,
    [
      poleId,
      userId,
      action,
      previousData ? JSON.stringify(previousData) : null,
      newData ? JSON.stringify(newData) : null,
      description
    ]
  );

  const poleRes = await client.query(
    `SELECT organization_id, zone_id, pole_code FROM poles WHERE pole_id = $1`,
    [poleId]
  );
  const pole = poleRes.rows[0];
  if (pole) {
    await createSystemAuditLog({
      organization_id: pole.organization_id,
      user_id: userId,
      module_name: 'postes',
      action,
      entity_type: 'pole',
      entity_id: poleId,
      pole_id: poleId,
      zone_id: pole.zone_id,
      description: description || `Acción ${action} en poste ${pole.pole_code}`,
      previous_data: previousData,
      new_data: newData,
      metadata: { pole_audit_log_id: result.rows[0].pole_audit_log_id },
      source: action.startsWith('sim_') ? 'simulation' : (userId ? 'user' : 'system'),
      ip_address: ipAddress
    }, { client });
  }

  return result.rows[0];
}

export async function listPoleAudit(client, poleId, { limit = 100, action, from, to } = {}) {
  const params = [poleId];
  const where = ['pal.pole_id = $1'];

  if (action) {
    params.push(action);
    where.push(`pal.action = $${params.length}`);
  }
  if (from) {
    params.push(from);
    where.push(`pal.created_at >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    where.push(`pal.created_at <= $${params.length}`);
  }
  params.push(limit);

  const { rows } = await client.query(
    `SELECT pal.pole_audit_log_id, pal.pole_id, pal.user_id,
            u.full_name AS user_name,
            pal.action, pal.previous_data, pal.new_data,
            pal.description, pal.created_at
       FROM pole_audit_logs pal
       LEFT JOIN users u ON u.user_id = pal.user_id
      WHERE ${where.join(' AND ')}
      ORDER BY pal.created_at DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}
