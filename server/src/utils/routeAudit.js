/**
 * Trazabilidad de trayectos (route_audit_logs).
 */

export async function logRouteAction(client, {
  routeSessionId,
  userId = null,
  action,
  previousData = null,
  newData = null,
  description = null
}) {
  if (!routeSessionId || !action) {
    throw new Error('routeAudit.logRouteAction requiere routeSessionId y action.');
  }
  const { rows } = await client.query(
    `INSERT INTO route_audit_logs (route_session_id, user_id, action, previous_data, new_data, description)
     VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
     RETURNING route_audit_log_id, created_at`,
    [
      routeSessionId,
      userId,
      action,
      previousData ? JSON.stringify(previousData) : null,
      newData ? JSON.stringify(newData) : null,
      description
    ]
  );
  return rows[0];
}

export async function listRouteAudit(client, routeSessionId, { limit = 200 } = {}) {
  const { rows } = await client.query(
    `SELECT ral.route_audit_log_id, ral.route_session_id, ral.user_id,
            u.full_name AS user_name,
            ral.action, ral.previous_data, ral.new_data,
            ral.description, ral.created_at
       FROM route_audit_logs ral
       LEFT JOIN users u ON u.user_id = ral.user_id
      WHERE ral.route_session_id = $1
      ORDER BY ral.created_at DESC
      LIMIT $2`,
    [routeSessionId, limit]
  );
  return rows;
}
