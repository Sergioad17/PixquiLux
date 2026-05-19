import { createSystemAuditLog } from './systemAudit.js';

/**
 * Registra una acción del módulo Mantenimiento en `maintenance_audit_logs`
 * y replica la entrada en `system_audit_logs` (bitácora global del sistema).
 *
 * Reglas:
 *  - No se borran ni editan registros.
 *  - Si la acción fue automática, user_id puede ser NULL.
 *  - Toda acción importante debe llamar a este helper.
 */
export async function logMaintenanceAction(client, {
  reportId,
  workOrderId = null,
  userId = null,
  ipAddress = null,
  action,
  previousData = null,
  newData = null,
  description,
  source = null
}) {
  if (!reportId) throw new Error('logMaintenanceAction requiere reportId.');
  if (!action) throw new Error('logMaintenanceAction requiere action.');
  if (!description) throw new Error('logMaintenanceAction requiere description.');

  const inserted = await client.query(
    `INSERT INTO maintenance_audit_logs
       (maintenance_report_id, maintenance_work_order_id, user_id, action,
        previous_data, new_data, description)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)
     RETURNING maintenance_audit_log_id, created_at`,
    [
      reportId,
      workOrderId,
      userId,
      action,
      previousData ? JSON.stringify(previousData) : null,
      newData ? JSON.stringify(newData) : null,
      description
    ]
  );

  const reportRes = await client.query(
    `SELECT mr.organization_id, mr.pole_id, mr.zone_id,
            mr.related_event_id, mr.related_diagnostic_id, mr.source
       FROM maintenance_reports mr
      WHERE mr.maintenance_report_id = $1`,
    [reportId]
  );
  const report = reportRes.rows[0];
  if (report) {
    await createSystemAuditLog({
      organization_id: report.organization_id,
      user_id: userId,
      module_name: 'mantenimiento',
      action,
      entity_type: 'maintenance_report',
      entity_id: reportId,
      pole_id: report.pole_id,
      zone_id: report.zone_id,
      event_id: report.related_event_id,
      diagnostic_id: report.related_diagnostic_id,
      maintenance_report_id: reportId,
      description,
      previous_data: previousData,
      new_data: newData,
      metadata: {
        maintenance_audit_log_id: inserted.rows[0].maintenance_audit_log_id,
        work_order_id: workOrderId || undefined
      },
      source: source || (userId ? 'user' : 'system'),
      ip_address: ipAddress
    }, { client });
  }

  return inserted.rows[0];
}

export async function listMaintenanceAudit(client, reportId, { action, from, to, limit = 200 } = {}) {
  const params = [reportId];
  const where = ['mal.maintenance_report_id = $1'];
  if (action) { params.push(action); where.push(`mal.action = $${params.length}`); }
  if (from)   { params.push(from);   where.push(`mal.created_at >= $${params.length}`); }
  if (to)     { params.push(to);     where.push(`mal.created_at <= $${params.length}`); }
  params.push(Number(limit) || 200);

  const { rows } = await client.query(
    `SELECT mal.maintenance_audit_log_id, mal.maintenance_report_id, mal.maintenance_work_order_id,
            mal.action, mal.description, mal.previous_data, mal.new_data, mal.created_at,
            u.user_id, u.full_name AS user_name
       FROM maintenance_audit_logs mal
       LEFT JOIN users u ON u.user_id = mal.user_id
      WHERE ${where.join(' AND ')}
      ORDER BY mal.created_at DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}
