import { pool, withTransaction } from '../db/pool.js';
import { logMaintenanceAction, listMaintenanceAudit } from '../utils/maintenanceAudit.js';
import { createMaintenanceEvent, closeMaintenanceEvent } from '../utils/maintenanceEvents.js';
import {
  markPoleUnderMaintenance,
  restorePoleActive,
  updateDeviceStatusByType
} from '../utils/maintenanceActions.js';

async function getIdByCode(client, table, idCol, codeCol, code) {
  const { rows } = await client.query(`SELECT ${idCol} AS id FROM ${table} WHERE ${codeCol} = $1`, [code]);
  return rows[0]?.id ?? null;
}

const OPEN_STATUSES = ['pending', 'in_review', 'assigned', 'in_progress', 'completed'];

const BASE_SELECT = `
  SELECT mr.maintenance_report_id, mr.organization_id,
         mrt.type_code, mrt.type_name,
         ms.status_code, ms.status_name,
         mr.priority, mr.title, mr.description, mr.source,
         mr.pole_id, p.pole_code, p.public_label AS pole_label,
         mr.zone_id, z.zone_name,
         mr.related_event_id, mr.related_diagnostic_id,
         mr.assigned_to_user_id, u.full_name AS assigned_to,
         mr.created_by_user_id, uc.full_name AS created_by,
         mr.scheduled_for, mr.started_at, mr.completed_at, mr.closed_at,
         mr.closure_note, mr.cancel_reason, mr.metadata,
         mr.reported_at, mr.updated_at
    FROM maintenance_reports mr
    JOIN maintenance_report_types mrt ON mrt.maintenance_report_type_id = mr.maintenance_report_type_id
    JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
    LEFT JOIN poles p ON p.pole_id = mr.pole_id
    LEFT JOIN zones z ON z.zone_id = mr.zone_id
    LEFT JOIN users u  ON u.user_id  = mr.assigned_to_user_id
    LEFT JOIN users uc ON uc.user_id = mr.created_by_user_id
`;

function buildFilters(filters = {}) {
  const where = [];
  const params = [];
  if (filters.organization_id) {
    params.push(Number(filters.organization_id));
    where.push(`mr.organization_id = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${String(filters.search).toLowerCase()}%`);
    const i = `$${params.length}`;
    where.push(`(LOWER(mr.title) LIKE ${i}
                 OR LOWER(COALESCE(mr.description,'')) LIKE ${i}
                 OR LOWER(COALESCE(p.pole_code,'')) LIKE ${i}
                 OR LOWER(COALESCE(z.zone_name,'')) LIKE ${i}
                 OR LOWER(mrt.type_name) LIKE ${i}
                 OR CAST(mr.maintenance_report_id AS TEXT) LIKE ${i})`);
  }
  if (filters.status)    { params.push(filters.status);    where.push(`ms.status_code = $${params.length}`); }
  if (filters.type)      { params.push(filters.type);      where.push(`mrt.type_code = $${params.length}`); }
  if (filters.priority)  { params.push(Number(filters.priority)); where.push(`mr.priority = $${params.length}`); }
  if (filters.zone_id)   { params.push(Number(filters.zone_id));  where.push(`mr.zone_id = $${params.length}`); }
  if (filters.pole_id)   { params.push(Number(filters.pole_id));  where.push(`mr.pole_id = $${params.length}`); }
  if (filters.assigned_to) { params.push(Number(filters.assigned_to)); where.push(`mr.assigned_to_user_id = $${params.length}`); }
  if (filters.source)    { params.push(filters.source);    where.push(`mr.source = $${params.length}`); }
  if (filters.date_from) { params.push(filters.date_from); where.push(`mr.reported_at >= $${params.length}`); }
  if (filters.date_to)   { params.push(filters.date_to);   where.push(`mr.reported_at <= $${params.length}`); }
  if (String(filters.only_critical) === 'true' || String(filters.only_critical) === '1') {
    where.push(`mr.priority >= 5`);
  }
  if (String(filters.only_open) === 'true' || String(filters.only_open) === '1') {
    params.push(OPEN_STATUSES);
    where.push(`ms.status_code = ANY($${params.length}::text[])`);
  }
  if (String(filters.only_from_alert) === 'true' || String(filters.only_from_alert) === '1') {
    where.push(`mr.related_event_id IS NOT NULL`);
  }
  if (String(filters.only_from_diagnostic) === 'true' || String(filters.only_from_diagnostic) === '1') {
    where.push(`mr.related_diagnostic_id IS NOT NULL`);
  }
  return { where, params };
}

export async function listReports(filters = {}) {
  const { where, params } = buildFilters(filters);
  const page  = Math.max(1, Number(filters.page)  || 1);
  const limit = Math.min(500, Math.max(1, Number(filters.limit) || 100));
  params.push(limit);
  params.push((page - 1) * limit);

  const { rows } = await pool.query(
    `${BASE_SELECT}
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY mr.reported_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

export async function getSummary(filters = {}) {
  const { where, params } = buildFilters({ ...filters, only_open: false, only_critical: false });
  const { rows } = await pool.query(
    `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE ms.status_code = 'pending')::int      AS pending,
        COUNT(*) FILTER (WHERE ms.status_code = 'in_review')::int    AS in_review,
        COUNT(*) FILTER (WHERE ms.status_code = 'assigned')::int     AS assigned,
        COUNT(*) FILTER (WHERE ms.status_code = 'in_progress')::int  AS in_progress,
        COUNT(*) FILTER (WHERE ms.status_code = 'completed' AND mr.completed_at::date = CURRENT_DATE)::int AS completed_today,
        COUNT(*) FILTER (WHERE ms.status_code = 'closed')::int       AS closed,
        COUNT(*) FILTER (WHERE ms.status_code = 'cancelled')::int    AS cancelled,
        COUNT(*) FILTER (WHERE mr.priority >= 5)::int                AS critical,
        COUNT(*) FILTER (WHERE mr.related_event_id IS NOT NULL)::int       AS from_alerts,
        COUNT(*) FILTER (WHERE mr.related_diagnostic_id IS NOT NULL)::int  AS from_diagnostics,
        COUNT(DISTINCT mr.pole_id) FILTER (WHERE mr.pole_id IS NOT NULL AND ms.status_code IN ('pending','in_review','assigned','in_progress'))::int AS poles_in_maintenance
       FROM maintenance_reports mr
       JOIN maintenance_report_types mrt ON mrt.maintenance_report_type_id = mr.maintenance_report_type_id
       JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
       LEFT JOIN poles p ON p.pole_id = mr.pole_id
       LEFT JOIN zones z ON z.zone_id = mr.zone_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`,
    params
  );

  const cameraSensor = await pool.query(
    `SELECT COUNT(*)::int AS cnt
       FROM maintenance_reports mr
       JOIN maintenance_report_types mrt ON mrt.maintenance_report_type_id = mr.maintenance_report_type_id
       JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
      WHERE ms.status_code IN ('pending','in_review','assigned','in_progress')
        AND mrt.type_code IN (
          'camera_obstructed','camera_offline','night_vision_failure','thermal_failure',
          'pir_failure','ldr_failure','current_anomaly','sensor_no_response',
          'microphone_failure','speaker_failure','intercom_failure','help_button_failure'
        )`
  );

  return { ...(rows[0] || {}), camera_sensor_failures: cameraSensor.rows[0]?.cnt ?? 0 };
}

export async function getReportById(id) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
    if (!rows.length) return null;
    const base = rows[0];

    const [poleState, devices, workOrders, related, audit] = await Promise.all([
      base.pole_id
        ? client.query(
            `SELECT p.pole_code, p.public_label, pm.model_name, pm.has_camera,
                    ps.status_code AS pole_status_code, ps.status_name AS pole_status_name,
                    pcs.light_intensity_percent, pcs.communication_online, pcs.risk_score,
                    pcs.last_telemetry_at
               FROM poles p
               JOIN pole_models pm   ON pm.pole_model_id = p.pole_model_id
               JOIN pole_statuses ps ON ps.pole_status_id = p.pole_status_id
               LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
              WHERE p.pole_id = $1`, [base.pole_id])
        : Promise.resolve({ rows: [] }),
      base.pole_id
        ? client.query(
            `SELECT d.device_id, d.device_code, dt.type_code, dt.type_name,
                    ds.status_code AS device_status_code, ds.status_name AS device_status_name
               FROM devices d
               JOIN device_types dt    ON dt.device_type_id = d.device_type_id
               JOIN device_statuses ds ON ds.device_status_id = d.device_status_id
              WHERE d.pole_id = $1
              ORDER BY dt.type_code`, [base.pole_id])
        : Promise.resolve({ rows: [] }),
      client.query(
        `SELECT wo.maintenance_work_order_id, wo.assigned_to_user_id, u.full_name AS assigned_to,
                ms.status_code, ms.status_name,
                wo.scheduled_for, wo.started_at, wo.completed_at, wo.resolution_notes,
                wo.created_at, wo.updated_at
           FROM maintenance_work_orders wo
           LEFT JOIN users u ON u.user_id = wo.assigned_to_user_id
           JOIN maintenance_statuses ms ON ms.maintenance_status_id = wo.maintenance_status_id
          WHERE wo.maintenance_report_id = $1
          ORDER BY wo.created_at DESC`, [id]),
      client.query(
        `SELECT
            (SELECT json_build_object(
                'event_id', e.event_id, 'title', e.title,
                'severity_code', es.severity_code, 'severity_name', es.severity_name,
                'status_code', st.status_code, 'status_name', st.status_name,
                'occurred_at', e.occurred_at)
              FROM system_events e
              JOIN event_severities es ON es.severity_id = e.severity_id
              JOIN event_statuses st ON st.event_status_id = e.event_status_id
              WHERE e.event_id = $1) AS event,
            (SELECT json_build_object(
                'diagnostic_id', d.diagnostic_id, 'title', d.title,
                'risk_level', d.risk_level, 'status', d.status,
                'priority', d.priority, 'created_at', d.created_at)
              FROM intelligent_diagnostics d
              WHERE d.diagnostic_id = $2) AS diagnostic`,
        [base.related_event_id, base.related_diagnostic_id]),
      listMaintenanceAudit(client, id, { limit: 30 })
    ]);

    return {
      ...base,
      pole_state: poleState.rows[0] || null,
      pole_devices: devices.rows,
      work_orders: workOrders.rows,
      related_event: related.rows[0]?.event || null,
      related_diagnostic: related.rows[0]?.diagnostic || null,
      audit
    };
  } finally { client.release(); }
}

async function insertReport(client, payload, { userId, ipAddress }) {
  const typeId = await getIdByCode(client, 'maintenance_report_types', 'maintenance_report_type_id', 'type_code', payload.maintenance_report_type_code);
  if (!typeId) { const err = new Error('maintenance_report_type_code inválido.'); err.statusCode = 400; throw err; }

  const statusCode = payload.status_code || 'pending';
  const statusId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', statusCode);
  if (!statusId) { const err = new Error('status_code inválido.'); err.statusCode = 400; throw err; }

  if (payload.pole_id) {
    const r = await client.query(`SELECT pole_id, deleted_at FROM poles WHERE pole_id = $1`, [payload.pole_id]);
    if (!r.rowCount) { const err = new Error('El poste indicado no existe.'); err.statusCode = 400; throw err; }
    if (r.rows[0].deleted_at) { const err = new Error('No se puede crear mantenimiento sobre un poste eliminado.'); err.statusCode = 400; throw err; }
  }

  if (payload.related_event_id) {
    const dup = await client.query(
      `SELECT 1 FROM maintenance_reports mr
        JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
       WHERE mr.related_event_id = $1 AND ms.status_code = ANY($2::text[])`,
      [payload.related_event_id, OPEN_STATUSES]);
    if (dup.rowCount) { const err = new Error('Ya existe un mantenimiento abierto para esa alerta.'); err.statusCode = 409; throw err; }
  }
  if (payload.related_diagnostic_id) {
    const dup = await client.query(
      `SELECT 1 FROM maintenance_reports mr
        JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
       WHERE mr.related_diagnostic_id = $1 AND ms.status_code = ANY($2::text[])`,
      [payload.related_diagnostic_id, OPEN_STATUSES]);
    if (dup.rowCount) { const err = new Error('Ya existe un mantenimiento abierto para ese diagnóstico.'); err.statusCode = 409; throw err; }
  }

  const title = payload.title || `Reporte de ${payload.maintenance_report_type_code}`;
  const ins = await client.query(
    `INSERT INTO maintenance_reports
       (organization_id, maintenance_report_type_id, pole_id, zone_id,
        created_by_user_id, related_event_id, related_diagnostic_id, source,
        title, description, priority, maintenance_status_id, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)
     RETURNING maintenance_report_id`,
    [
      payload.organization_id, typeId,
      payload.pole_id || null, payload.zone_id || null,
      userId,
      payload.related_event_id || null,
      payload.related_diagnostic_id || null,
      payload.source || 'manual',
      title, payload.description || null,
      Number(payload.priority) || 3, statusId,
      JSON.stringify(payload.metadata || {})
    ]
  );
  const reportId = ins.rows[0].maintenance_report_id;

  await markPoleUnderMaintenance(client, { poleId: payload.pole_id, typeCode: payload.maintenance_report_type_code });

  const eventId = await createMaintenanceEvent(client, {
    organizationId: payload.organization_id,
    poleId: payload.pole_id || null,
    zoneId: payload.zone_id || null,
    reportId,
    priority: payload.priority,
    title,
    description: payload.description || title,
    metadata: { source: payload.source || 'manual' }
  });

  await logMaintenanceAction(client, {
    reportId, userId, ipAddress,
    action: 'report_created',
    newData: { type_code: payload.maintenance_report_type_code, status_code: statusCode, priority: payload.priority },
    description: `Reporte creado: ${title}`,
    source: payload.source || (userId ? 'user' : 'system')
  });

  return { maintenance_report_id: reportId, system_event_id: eventId || null };
}

export async function createReport(payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction((client) => insertReport(client, payload, { userId, ipAddress }));
}

export async function updateReport(id, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const cur = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
    if (!cur.rowCount) { const err = new Error('Reporte no encontrado.'); err.statusCode = 404; throw err; }
    const prev = cur.rows[0];

    if (['closed', 'cancelled'].includes(prev.status_code)) {
      const err = new Error('No se puede editar un reporte cerrado o cancelado.'); err.statusCode = 400; throw err;
    }

    const updates = [];
    const params = [id];

    if (payload.maintenance_report_type_code !== undefined) {
      const typeId = await getIdByCode(client, 'maintenance_report_types', 'maintenance_report_type_id', 'type_code', payload.maintenance_report_type_code);
      if (!typeId) { const err = new Error('Tipo inválido.'); err.statusCode = 400; throw err; }
      params.push(typeId); updates.push(`maintenance_report_type_id = $${params.length}`);
    }
    if (payload.title !== undefined)        { params.push(payload.title);        updates.push(`title = $${params.length}`); }
    if (payload.description !== undefined)  { params.push(payload.description);  updates.push(`description = $${params.length}`); }
    if (payload.priority !== undefined)     { params.push(Number(payload.priority)); updates.push(`priority = $${params.length}`); }
    if (payload.pole_id !== undefined)      { params.push(payload.pole_id || null); updates.push(`pole_id = $${params.length}`); }
    if (payload.zone_id !== undefined)      { params.push(payload.zone_id || null); updates.push(`zone_id = $${params.length}`); }
    if (payload.source !== undefined)       { params.push(payload.source); updates.push(`source = $${params.length}`); }
    if (payload.metadata !== undefined)     { params.push(JSON.stringify(payload.metadata || {})); updates.push(`metadata = $${params.length}::jsonb`); }

    if (!updates.length) return { maintenance_report_id: id, updated: false };

    updates.push(`updated_at = now()`);
    await client.query(
      `UPDATE maintenance_reports SET ${updates.join(', ')} WHERE maintenance_report_id = $1`,
      params
    );

    await logMaintenanceAction(client, {
      reportId: id, userId, ipAddress,
      action: 'report_updated',
      previousData: {
        type_code: prev.type_code, title: prev.title, description: prev.description,
        priority: prev.priority, pole_id: prev.pole_id, zone_id: prev.zone_id, source: prev.source
      },
      newData: payload,
      description: 'Reporte editado'
    });

    if (payload.priority !== undefined && Number(payload.priority) !== Number(prev.priority)) {
      await logMaintenanceAction(client, {
        reportId: id, userId, ipAddress,
        action: 'priority_changed',
        previousData: { priority: prev.priority },
        newData: { priority: Number(payload.priority) },
        description: `Prioridad ${prev.priority} → ${payload.priority}`
      });
    }

    return { maintenance_report_id: id, updated: true };
  });
}

async function applyStatusChange(client, id, { status_code, note, action_taken }, { userId, ipAddress }) {
  const cur = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
  if (!cur.rowCount) { const err = new Error('Reporte no encontrado.'); err.statusCode = 404; throw err; }
  const prev = cur.rows[0];

  if (['closed', 'cancelled'].includes(prev.status_code) && status_code !== prev.status_code) {
    const err = new Error('Los reportes cerrados o cancelados no aceptan más cambios.'); err.statusCode = 400; throw err;
  }

  const newStatusId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', status_code);
  if (!newStatusId) { const err = new Error('status_code inválido.'); err.statusCode = 400; throw err; }

  const sets = [`maintenance_status_id = $2`, `updated_at = now()`];
  const params = [id, newStatusId];

  if (status_code === 'in_progress') {
    sets.push(`started_at = COALESCE(started_at, now())`);
  } else if (status_code === 'completed') {
    sets.push(`completed_at = COALESCE(completed_at, now())`);
  } else if (status_code === 'closed') {
    sets.push(`closed_at = COALESCE(closed_at, now())`);
    if (note) { params.push(note); sets.push(`closure_note = $${params.length}`); }
  } else if (status_code === 'cancelled') {
    sets.push(`closed_at = COALESCE(closed_at, now())`);
    if (note) { params.push(note); sets.push(`cancel_reason = $${params.length}`); }
  }

  await client.query(
    `UPDATE maintenance_reports SET ${sets.join(', ')} WHERE maintenance_report_id = $1`,
    params
  );

  if (status_code === 'completed' || status_code === 'closed') {
    await restorePoleActive(client, { poleId: prev.pole_id, typeCode: prev.type_code });
    await updateDeviceStatusByType(client, { poleId: prev.pole_id, typeCode: prev.type_code, action: 'restore' });
    if (prev.related_event_id) await closeMaintenanceEvent(client, prev.related_event_id);
  }

  await logMaintenanceAction(client, {
    reportId: id, userId, ipAddress,
    action: `status_${status_code}`,
    previousData: { status_code: prev.status_code },
    newData: { status_code, note: note || null, action_taken: action_taken || null },
    description: note
      ? `Estado: ${prev.status_code} → ${status_code} · ${note}`
      : `Estado: ${prev.status_code} → ${status_code}`
  });

  return { maintenance_report_id: id, status_code };
}

export async function changeStatus(id, body, ctx) {
  return withTransaction((client) => applyStatusChange(client, id, body, ctx));
}

export async function assign(id, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const cur = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
    if (!cur.rowCount) { const err = new Error('Reporte no encontrado.'); err.statusCode = 404; throw err; }
    const prev = cur.rows[0];
    if (['closed', 'cancelled'].includes(prev.status_code)) {
      const err = new Error('No se asigna a reportes cerrados o cancelados.'); err.statusCode = 400; throw err;
    }

    const assignedId = Number(payload.assigned_to_user_id);
    const userCheck = await client.query(`SELECT user_id FROM users WHERE user_id = $1`, [assignedId]);
    if (!userCheck.rowCount) { const err = new Error('Usuario asignado no existe.'); err.statusCode = 400; throw err; }

    const assignedStatusId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', 'assigned');

    await client.query(
      `UPDATE maintenance_reports
          SET assigned_to_user_id = $2,
              scheduled_for = $3,
              maintenance_status_id = COALESCE($4, maintenance_status_id),
              updated_at = now()
        WHERE maintenance_report_id = $1`,
      [id, assignedId, payload.scheduled_for || null, assignedStatusId]
    );

    const woIns = await client.query(
      `INSERT INTO maintenance_work_orders
         (maintenance_report_id, assigned_to_user_id, maintenance_status_id, scheduled_for, resolution_notes)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING maintenance_work_order_id`,
      [id, assignedId, assignedStatusId, payload.scheduled_for || null, payload.note || null]
    );

    await logMaintenanceAction(client, {
      reportId: id, workOrderId: woIns.rows[0].maintenance_work_order_id,
      userId, ipAddress,
      action: 'report_assigned',
      previousData: { assigned_to_user_id: prev.assigned_to_user_id, status_code: prev.status_code },
      newData: { assigned_to_user_id: assignedId, status_code: 'assigned', scheduled_for: payload.scheduled_for || null },
      description: payload.note
        ? `Asignado a usuario #${assignedId} · ${payload.note}`
        : `Asignado a usuario #${assignedId}`
    });

    return {
      maintenance_report_id: id,
      assigned_to_user_id: assignedId,
      maintenance_work_order_id: woIns.rows[0].maintenance_work_order_id
    };
  });
}

export async function createWorkOrder(id, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const cur = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
    if (!cur.rowCount) { const err = new Error('Reporte no encontrado.'); err.statusCode = 404; throw err; }
    const prev = cur.rows[0];
    if (['closed', 'cancelled'].includes(prev.status_code)) {
      const err = new Error('No se crean órdenes en reportes cerrados o cancelados.'); err.statusCode = 400; throw err;
    }

    const statusId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', payload.status_code || 'assigned');
    const ins = await client.query(
      `INSERT INTO maintenance_work_orders
         (maintenance_report_id, assigned_to_user_id, maintenance_status_id, scheduled_for, resolution_notes)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING maintenance_work_order_id`,
      [id, Number(payload.assigned_to_user_id), statusId, payload.scheduled_for || null, payload.resolution_notes || null]
    );

    await logMaintenanceAction(client, {
      reportId: id, workOrderId: ins.rows[0].maintenance_work_order_id,
      userId, ipAddress,
      action: 'work_order_created',
      newData: payload,
      description: `Orden de trabajo creada para usuario #${payload.assigned_to_user_id}`
    });

    return { maintenance_work_order_id: ins.rows[0].maintenance_work_order_id };
  });
}

export async function updateWorkOrder(workOrderId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const cur = await client.query(
      `SELECT wo.*, mr.organization_id FROM maintenance_work_orders wo
         JOIN maintenance_reports mr ON mr.maintenance_report_id = wo.maintenance_report_id
        WHERE wo.maintenance_work_order_id = $1`, [workOrderId]);
    if (!cur.rowCount) { const err = new Error('Orden de trabajo no encontrada.'); err.statusCode = 404; throw err; }
    const prev = cur.rows[0];

    const updates = [];
    const params = [workOrderId];

    if (payload.assigned_to_user_id !== undefined) { params.push(Number(payload.assigned_to_user_id)); updates.push(`assigned_to_user_id = $${params.length}`); }
    if (payload.status_code !== undefined) {
      const statusId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', payload.status_code);
      if (!statusId) { const err = new Error('status_code inválido.'); err.statusCode = 400; throw err; }
      params.push(statusId); updates.push(`maintenance_status_id = $${params.length}`);
    }
    if (payload.scheduled_for !== undefined)    { params.push(payload.scheduled_for || null); updates.push(`scheduled_for = $${params.length}`); }
    if (payload.started_at !== undefined)       { params.push(payload.started_at || null);    updates.push(`started_at = $${params.length}`); }
    if (payload.completed_at !== undefined)     { params.push(payload.completed_at || null);  updates.push(`completed_at = $${params.length}`); }
    if (payload.resolution_notes !== undefined) { params.push(payload.resolution_notes || null); updates.push(`resolution_notes = $${params.length}`); }

    if (!updates.length) return { maintenance_work_order_id: workOrderId, updated: false };
    updates.push(`updated_at = now()`);
    await client.query(`UPDATE maintenance_work_orders SET ${updates.join(', ')} WHERE maintenance_work_order_id = $1`, params);

    await logMaintenanceAction(client, {
      reportId: prev.maintenance_report_id, workOrderId,
      userId, ipAddress,
      action: 'work_order_updated',
      previousData: prev,
      newData: payload,
      description: 'Orden de trabajo actualizada'
    });

    return { maintenance_work_order_id: workOrderId, updated: true };
  });
}

export async function closeReport(id, payload, ctx) {
  return changeStatus(id, { status_code: 'closed', note: payload.note, action_taken: payload.action_taken }, ctx);
}

export async function cancelReport(id, payload, ctx) {
  return changeStatus(id, { status_code: 'cancelled', note: payload.reason }, ctx);
}

export async function getAudit(id, query = {}) {
  const client = await pool.connect();
  try {
    return await listMaintenanceAudit(client, id, {
      action: query.action || null,
      from: query.from || null,
      to: query.to || null,
      limit: Number(query.limit) || 200
    });
  } finally { client.release(); }
}

export async function getTimeline(id) {
  const client = await pool.connect();
  try {
    const reportRes = await client.query(`${BASE_SELECT} WHERE mr.maintenance_report_id = $1`, [id]);
    if (!reportRes.rowCount) { const err = new Error('Reporte no encontrado.'); err.statusCode = 404; throw err; }
    const report = reportRes.rows[0];

    const auditRes = await client.query(
      `SELECT mal.created_at, mal.action, mal.description, u.full_name AS user_name
         FROM maintenance_audit_logs mal
         LEFT JOIN users u ON u.user_id = mal.user_id
        WHERE mal.maintenance_report_id = $1
        ORDER BY mal.created_at ASC`, [id]);

    const sysLogsRes = await client.query(
      `SELECT created_at, action, description, source, module_name
         FROM system_audit_logs
        WHERE maintenance_report_id = $1
        ORDER BY created_at ASC
        LIMIT 200`, [id]);

    const eventsRes = report.related_event_id
      ? await client.query(
          `SELECT e.occurred_at AS created_at,
                  COALESCE(et.event_name, 'Evento') AS action,
                  e.title AS description,
                  'event' AS source
             FROM system_events e
             LEFT JOIN event_types et ON et.event_type_id = e.event_type_id
            WHERE e.event_id = $1
            ORDER BY e.occurred_at ASC`, [report.related_event_id])
      : { rows: [] };

    const timeline = [];
    auditRes.rows.forEach((r) => timeline.push({
      created_at: r.created_at, action: r.action, description: r.description,
      source: 'audit', user_name: r.user_name || null
    }));
    sysLogsRes.rows.forEach((r) => timeline.push({
      created_at: r.created_at, action: r.action, description: r.description,
      source: r.source || r.module_name, user_name: null
    }));
    eventsRes.rows.forEach((r) => timeline.push({
      created_at: r.created_at, action: r.action, description: r.description,
      source: 'event', user_name: null
    }));

    timeline.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    return timeline;
  } finally { client.release(); }
}

export async function createFromAlert(eventId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const evRes = await client.query(
      `SELECT e.event_id, e.organization_id, e.pole_id, e.zone_id, e.title, e.description,
              es.severity_code, et.event_name
         FROM system_events e
         JOIN event_severities es ON es.severity_id = e.severity_id
         JOIN event_types et ON et.event_type_id = e.event_type_id
        WHERE e.event_id = $1`, [eventId]);
    if (!evRes.rowCount) { const err = new Error('Alerta no encontrada.'); err.statusCode = 404; throw err; }
    const ev = evRes.rows[0];

    const dup = await client.query(
      `SELECT 1 FROM maintenance_reports mr
         JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
        WHERE mr.related_event_id = $1 AND ms.status_code = ANY($2::text[])`,
      [eventId, OPEN_STATUSES]);
    if (dup.rowCount) { const err = new Error('Ya existe un mantenimiento abierto para esa alerta.'); err.statusCode = 409; throw err; }

    const priorityFromSev = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };
    const priority = Number(payload.priority) || priorityFromSev[ev.severity_code] || 3;

    const result = await insertReport(client, {
      organization_id: ev.organization_id,
      maintenance_report_type_code: payload.maintenance_report_type_code,
      pole_id: ev.pole_id, zone_id: ev.zone_id,
      related_event_id: eventId,
      source: 'alerta',
      title: payload.title || `Desde alerta: ${ev.title || ev.event_name}`,
      description: payload.description || ev.description || ev.title,
      priority,
      metadata: { from_alert: true, severity_code: ev.severity_code }
    }, { userId, ipAddress });

    const inReviewId = await getIdByCode(client, 'event_statuses', 'event_status_id', 'status_code', 'in_review');
    if (inReviewId) {
      await client.query(`UPDATE system_events SET event_status_id = $2 WHERE event_id = $1 AND event_status_id <> $2`, [eventId, inReviewId]);
    }

    return result;
  });
}

export async function createFromDiagnostic(diagnosticId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const dRes = await client.query(
      `SELECT diagnostic_id, organization_id, pole_id, zone_id, title, description,
              priority, related_event_id
         FROM intelligent_diagnostics
        WHERE diagnostic_id = $1`, [diagnosticId]);
    if (!dRes.rowCount) { const err = new Error('Diagnóstico no encontrado.'); err.statusCode = 404; throw err; }
    const d = dRes.rows[0];

    const dup = await client.query(
      `SELECT 1 FROM maintenance_reports mr
         JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
        WHERE mr.related_diagnostic_id = $1 AND ms.status_code = ANY($2::text[])`,
      [diagnosticId, OPEN_STATUSES]);
    if (dup.rowCount) { const err = new Error('Ya existe un mantenimiento abierto para ese diagnóstico.'); err.statusCode = 409; throw err; }

    const result = await insertReport(client, {
      organization_id: d.organization_id,
      maintenance_report_type_code: payload.maintenance_report_type_code,
      pole_id: d.pole_id, zone_id: d.zone_id,
      related_event_id: d.related_event_id || null,
      related_diagnostic_id: diagnosticId,
      source: 'diagnostico',
      title: payload.title || `Desde diagnóstico: ${d.title}`,
      description: payload.description || d.description,
      priority: Number(payload.priority) || Number(d.priority) || 3,
      metadata: { from_diagnostic: true }
    }, { userId, ipAddress });

    await client.query(
      `UPDATE intelligent_diagnostics
          SET status = CASE WHEN status IN ('nuevo','en_atencion') THEN 'en_atencion' ELSE status END,
              related_maintenance_report_id = $2,
              reviewed_at = COALESCE(reviewed_at, now())
        WHERE diagnostic_id = $1`,
      [diagnosticId, result.maintenance_report_id]);

    return result;
  });
}

export async function getCatalogs() {
  const client = await pool.connect();
  try {
    const [orgs, statuses, types, zones, poles, users] = await Promise.all([
      client.query(`SELECT organization_id, organization_name FROM organizations ORDER BY organization_name`),
      client.query(`SELECT maintenance_status_id, status_code, status_name FROM maintenance_statuses ORDER BY status_code`),
      client.query(`SELECT maintenance_report_type_id, type_code, type_name FROM maintenance_report_types ORDER BY type_name`),
      client.query(`SELECT zone_id, organization_id, zone_code, zone_name FROM zones ORDER BY zone_name`),
      client.query(`SELECT p.pole_id, p.organization_id, p.pole_code, p.public_label
                      FROM poles p WHERE p.deleted_at IS NULL ORDER BY p.pole_code`),
      client.query(`SELECT user_id, organization_id, full_name FROM users WHERE deleted_at IS NULL ORDER BY full_name`)
    ]);
    return {
      organizations: orgs.rows,
      statuses: statuses.rows,
      types: types.rows,
      zones: zones.rows,
      poles: poles.rows,
      users: users.rows
    };
  } finally { client.release(); }
}
