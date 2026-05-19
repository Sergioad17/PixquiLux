import { createSystemAuditLog } from './systemAudit.js';

export async function logAlertAction(client, { eventId, userId = null, ipAddress = null, action, previousStatusId = null, newStatusId = null, previousSeverityId = null, newSeverityId = null, description = null, metadata = null }) {
  const { rows } = await client.query(
    `INSERT INTO alert_audit_logs (event_id, user_id, action, previous_status_id, new_status_id, previous_severity_id, new_severity_id, description, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9::jsonb,'{}'::jsonb))
     RETURNING alert_audit_log_id, created_at`,
    [eventId, userId, action, previousStatusId, newStatusId, previousSeverityId, newSeverityId, description, metadata ? JSON.stringify(metadata) : null]
  );

  const eventRes = await client.query(
    `SELECT e.organization_id, e.pole_id, e.zone_id, e.route_session_id, e.title, et.event_name
       FROM system_events e
       JOIN event_types et ON et.event_type_id = e.event_type_id
      WHERE e.event_id = $1`,
    [eventId]
  );
  const event = eventRes.rows[0];
  if (event) {
    await createSystemAuditLog({
      organization_id: event.organization_id,
      user_id: userId,
      module_name: 'alertas',
      action,
      entity_type: 'system_event',
      entity_id: eventId,
      pole_id: event.pole_id,
      zone_id: event.zone_id,
      event_id: eventId,
      route_session_id: event.route_session_id,
      maintenance_report_id: metadata?.maintenance_report_id || null,
      diagnostic_id: metadata?.diagnostic_id || null,
      description: description || `${action} - ${event.event_name || event.title || `Alerta ${eventId}`}`,
      previous_data: {
        status_id: previousStatusId,
        severity_id: previousSeverityId
      },
      new_data: {
        status_id: newStatusId,
        severity_id: newSeverityId
      },
      metadata: { ...(metadata || {}), alert_audit_log_id: rows[0].alert_audit_log_id },
      source: userId ? 'user' : 'system',
      ip_address: ipAddress
    }, { client });
  }

  return rows[0];
}

export async function listAlertAudit(client, eventId, { action, from, to, limit = 100 } = {}) {
  const params = [eventId];
  const where = ['aal.event_id = $1'];
  if (action) { params.push(action); where.push(`aal.action = $${params.length}`); }
  if (from) { params.push(from); where.push(`aal.created_at >= $${params.length}`); }
  if (to) { params.push(to); where.push(`aal.created_at <= $${params.length}`); }
  params.push(Number(limit) || 100);

  const { rows } = await client.query(
    `SELECT aal.alert_audit_log_id, aal.event_id, aal.action, aal.description, aal.metadata, aal.created_at,
            u.user_id, u.full_name AS user_name,
            ps.status_code AS previous_status_code, ps.status_name AS previous_status_name,
            ns.status_code AS new_status_code, ns.status_name AS new_status_name,
            psev.severity_code AS previous_severity_code, nsev.severity_code AS new_severity_code
       FROM alert_audit_logs aal
       LEFT JOIN users u ON u.user_id = aal.user_id
       LEFT JOIN event_statuses ps ON ps.event_status_id = aal.previous_status_id
       LEFT JOIN event_statuses ns ON ns.event_status_id = aal.new_status_id
       LEFT JOIN event_severities psev ON psev.severity_id = aal.previous_severity_id
       LEFT JOIN event_severities nsev ON nsev.severity_id = aal.new_severity_id
      WHERE ${where.join(' AND ')}
      ORDER BY aal.created_at DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}
