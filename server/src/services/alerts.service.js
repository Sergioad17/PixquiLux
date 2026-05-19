import { pool, withTransaction } from '../db/pool.js';
import { logAlertAction, listAlertAudit } from '../utils/alertAudit.js';
import { applyAlertActionRules } from '../utils/alertActions.js';

async function getIdByCode(client, table, idCol, codeCol, code) {
  const { rows } = await client.query(`SELECT ${idCol} AS id FROM ${table} WHERE ${codeCol} = $1`, [code]);
  return rows[0]?.id ?? null;
}

function buildFilters(filters = {}) {
  const params = [];
  const where = [];
  if (filters.search) {
    params.push(`%${String(filters.search).toLowerCase()}%`);
    const i = `$${params.length}`;
    where.push(`(LOWER(e.title) LIKE ${i} OR LOWER(COALESCE(e.description,'')) LIKE ${i} OR LOWER(COALESCE(p.pole_code,'')) LIKE ${i} OR LOWER(COALESCE(z.zone_name,'')) LIKE ${i} OR CAST(e.event_id AS TEXT) LIKE ${i})`);
  }
  if (filters.category) { params.push(filters.category); where.push(`et.category = $${params.length}`); }
  if (filters.event_type) { params.push(filters.event_type); where.push(`et.event_code = $${params.length}`); }
  if (filters.severity) { params.push(filters.severity); where.push(`es.severity_code = $${params.length}`); }
  if (filters.status) { params.push(filters.status); where.push(`st.status_code = $${params.length}`); }
  if (filters.zone_id) { params.push(Number(filters.zone_id)); where.push(`e.zone_id = $${params.length}`); }
  if (filters.pole_id) { params.push(Number(filters.pole_id)); where.push(`e.pole_id = $${params.length}`); }
  if (filters.date_from) { params.push(filters.date_from); where.push(`e.occurred_at >= $${params.length}`); }
  if (filters.date_to) { params.push(filters.date_to); where.push(`e.occurred_at <= $${params.length}`); }
  if (String(filters.only_critical) === 'true' || String(filters.only_critical) === '1') where.push(`es.severity_code = 'critical'`);
  if (String(filters.only_open) === 'true' || String(filters.only_open) === '1') where.push(`st.status_code IN ('open', 'acknowledged', 'in_review')`);
  return { where, params };
}

const ALERT_BASE_SELECT = `
  SELECT e.event_id, et.event_code, et.event_name, et.category, et.requires_human_review,
         es.severity_code, es.severity_name, es.severity_level,
         st.status_code, st.status_name,
         e.pole_id, p.pole_code, e.zone_id, z.zone_name,
         e.route_session_id, e.title, e.description, e.confidence_percent, e.risk_score,
         COALESCE(di.max_diagnostic_risk, 0) AS diagnostic_risk_score,
         CASE
          WHEN COALESCE(di.max_diagnostic_risk, 0) >= 80 THEN 1
          WHEN COALESCE(di.max_diagnostic_risk, 0) >= 60 THEN 2
          WHEN COALESCE(di.max_diagnostic_risk, 0) >= 30 THEN 3
          ELSE 4
         END AS diagnostic_priority,
         e.occurred_at, e.acknowledged_at, e.resolved_at, e.metadata
    FROM system_events e
    JOIN event_types et ON et.event_type_id = e.event_type_id
    JOIN event_severities es ON es.severity_id = e.severity_id
    JOIN event_statuses st ON st.event_status_id = e.event_status_id
    LEFT JOIN poles p ON p.pole_id = e.pole_id
    LEFT JOIN zones z ON z.zone_id = e.zone_id
    LEFT JOIN LATERAL (
      SELECT MAX(idg.risk_score) AS max_diagnostic_risk
      FROM intelligent_diagnostics idg
      WHERE idg.related_event_id = e.event_id
        AND idg.status IN ('nuevo', 'en_atencion')
    ) di ON true
`;

export async function listAlerts(filters = {}) {
  const { where, params } = buildFilters(filters);
  const { rows } = await pool.query(
    `${ALERT_BASE_SELECT}
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY e.occurred_at DESC
     LIMIT 500`,
    params
  );
  return rows;
}

export async function getAlertsSummary(filters = {}) {
  const { where, params } = buildFilters(filters);
  const { rows } = await pool.query(
    `SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE st.status_code IN ('open','acknowledged','in_review'))::int AS active,
      COUNT(*) FILTER (WHERE es.severity_code = 'critical')::int AS critical,
      COUNT(*) FILTER (WHERE st.status_code = 'in_review')::int AS in_review,
      COUNT(*) FILTER (WHERE st.status_code = 'resolved' AND e.resolved_at::date = CURRENT_DATE)::int AS resolved_today,
      COUNT(*) FILTER (WHERE et.category = 'alumbrado')::int AS alumbrado,
      COUNT(*) FILTER (WHERE et.category = 'seguridad')::int AS seguridad,
      COUNT(*) FILTER (WHERE et.category = 'ruta')::int AS ruta,
      COUNT(*) FILTER (WHERE et.category = 'mantenimiento')::int AS mantenimiento
     FROM system_events e
     JOIN event_types et ON et.event_type_id = e.event_type_id
     JOIN event_severities es ON es.severity_id = e.severity_id
     JOIN event_statuses st ON st.event_status_id = e.event_status_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`,
    params
  );
  return rows[0] || {};
}

export async function getAlertById(eventId) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query(`${ALERT_BASE_SELECT} WHERE e.event_id = $1`, [eventId]);
    if (!rows.length) return null;
    const base = rows[0];

    const [poleState, maintenance, route, audit] = await Promise.all([
      base.pole_id
        ? client.query(`SELECT p.pole_code, pm.model_name, pm.has_camera, pcs.light_intensity_percent, pcs.communication_online, pcs.risk_score, pcs.night_vision_active, pcs.thermal_active
                          FROM poles p
                          JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
                          LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
                         WHERE p.pole_id = $1`, [base.pole_id])
        : Promise.resolve({ rows: [] }),
      client.query(`SELECT mr.maintenance_report_id, mr.title, mr.description, mr.priority, mr.reported_at,
                           ms.status_code AS maintenance_status_code, ms.status_name AS maintenance_status_name
                      FROM maintenance_reports mr
                      JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
                     WHERE mr.related_event_id = $1
                     ORDER BY mr.reported_at DESC`, [eventId]),
      base.route_session_id
        ? client.query(`SELECT route_session_id, started_at, finished_at, safety_score FROM route_sessions WHERE route_session_id = $1`, [base.route_session_id])
        : Promise.resolve({ rows: [] }),
      listAlertAudit(client, eventId, { limit: 50 })
    ]);

    return {
      ...base,
      pole_state: poleState.rows[0] || null,
      maintenance_reports: maintenance.rows,
      route_session: route.rows[0] || null,
      audit
    };
  } finally { client.release(); }
}

export async function updateAlertStatus(eventId, { status_code, note, action_taken }, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const prevRes = await client.query(`SELECT e.event_id, e.event_status_id, e.severity_id, st.status_code, es.severity_code
                                          FROM system_events e
                                          JOIN event_statuses st ON st.event_status_id = e.event_status_id
                                          JOIN event_severities es ON es.severity_id = e.severity_id
                                         WHERE e.event_id = $1`, [eventId]);
    if (!prevRes.rowCount) { const err = new Error('Alerta no encontrada.'); err.statusCode = 404; throw err; }
    const prev = prevRes.rows[0];

    if (['critical'].includes(prev.severity_code) && ['resolved', 'false_positive'].includes(status_code) && !String(note || '').trim()) {
      const err = new Error('Las alertas críticas requieren nota para cierre.'); err.statusCode = 400; throw err;
    }

    const newStatusId = await getIdByCode(client, 'event_statuses', 'event_status_id', 'status_code', status_code);
    if (!newStatusId) { const err = new Error('status_code inválido.'); err.statusCode = 400; throw err; }

    await client.query(
      `UPDATE system_events
          SET event_status_id = $2,
              acknowledged_at = CASE WHEN $3 = 'acknowledged' AND acknowledged_at IS NULL THEN now() ELSE acknowledged_at END,
              resolved_at = CASE WHEN $3 IN ('resolved','false_positive') THEN now() ELSE resolved_at END
        WHERE event_id = $1`,
      [eventId, newStatusId, status_code]
    );

    await logAlertAction(client, {
      eventId, userId, ipAddress, action: `status_${status_code}`,
      previousStatusId: prev.event_status_id,
      newStatusId,
      previousSeverityId: prev.severity_id,
      newSeverityId: prev.severity_id,
      description: note || action_taken || `Cambio de estado a ${status_code}`,
      metadata: { action_taken: action_taken || null }
    });

    return { event_id: eventId, status_code };
  });
}

export async function updateAlertSeverity(eventId, { severity_code, reason }, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const prevRes = await client.query(`SELECT event_id, severity_id FROM system_events WHERE event_id = $1`, [eventId]);
    if (!prevRes.rowCount) { const err = new Error('Alerta no encontrada.'); err.statusCode = 404; throw err; }
    const prev = prevRes.rows[0];

    const newSeverityId = await getIdByCode(client, 'event_severities', 'severity_id', 'severity_code', severity_code);
    if (!newSeverityId) { const err = new Error('severity_code inválido.'); err.statusCode = 400; throw err; }

    await client.query(`UPDATE system_events SET severity_id = $2 WHERE event_id = $1`, [eventId, newSeverityId]);

    await logAlertAction(client, {
      eventId, userId, ipAddress, action: 'severity_changed',
      previousSeverityId: prev.severity_id,
      newSeverityId,
      description: reason,
      metadata: { reason }
    });

    return { event_id: eventId, severity_code };
  });
}

export async function createMaintenanceFromAlert(eventId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const evRes = await client.query(`SELECT event_id, organization_id, pole_id, zone_id, event_status_id FROM system_events WHERE event_id = $1`, [eventId]);
    if (!evRes.rowCount) { const err = new Error('Alerta no encontrada.'); err.statusCode = 404; throw err; }
    const ev = evRes.rows[0];

    const typeId = await getIdByCode(client, 'maintenance_report_types', 'maintenance_report_type_id', 'type_code', payload.maintenance_report_type_code);
    const statusPendingId = await getIdByCode(client, 'maintenance_statuses', 'maintenance_status_id', 'status_code', 'pending');
    const inReviewId = await getIdByCode(client, 'event_statuses', 'event_status_id', 'status_code', 'in_review');
    if (!typeId || !statusPendingId) { const err = new Error('Tipo o estado de mantenimiento inválido.'); err.statusCode = 400; throw err; }

    const ins = await client.query(
      `INSERT INTO maintenance_reports (
         organization_id, maintenance_report_type_id, pole_id, zone_id, created_by_user_id, related_event_id,
         title, description, priority, maintenance_status_id
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING maintenance_report_id`,
      [ev.organization_id, typeId, ev.pole_id, ev.zone_id, userId, eventId, payload.title, payload.description || null, Number(payload.priority) || 3, statusPendingId]
    );

    if (inReviewId && ev.event_status_id !== inReviewId) {
      await client.query(`UPDATE system_events SET event_status_id = $2 WHERE event_id = $1`, [eventId, inReviewId]);
    }

    await logAlertAction(client, {
      eventId, userId, ipAddress, action: 'maintenance_created_from_alert',
      description: payload.description || payload.title,
      metadata: { maintenance_report_id: ins.rows[0].maintenance_report_id }
    });

    return { event_id: eventId, maintenance_report_id: ins.rows[0].maintenance_report_id };
  });
}

export async function createLightingFromAlert(eventId, { target_intensity_percent, reason }, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const evRes = await client.query(`SELECT event_id, pole_id FROM system_events WHERE event_id = $1`, [eventId]);
    if (!evRes.rowCount) { const err = new Error('Alerta no encontrada.'); err.statusCode = 404; throw err; }
    const ev = evRes.rows[0];
    if (!ev.pole_id) { const err = new Error('La alerta no está asociada a un poste.'); err.statusCode = 400; throw err; }

    const { rows } = await client.query(
      `INSERT INTO lighting_commands (pole_id, requested_by_event_id, target_intensity_percent, reason, command_status, issued_at, applied_at)
       VALUES ($1,$2,$3,$4,'aplicado', now(), now())
       RETURNING lighting_command_id`,
      [ev.pole_id, eventId, Number(target_intensity_percent), reason]
    );

    await client.query(`INSERT INTO pole_current_state (pole_id, light_intensity_percent, communication_online)
                        VALUES ($1,$2,true)
                        ON CONFLICT (pole_id) DO UPDATE SET light_intensity_percent = EXCLUDED.light_intensity_percent, updated_at = now()`,
      [ev.pole_id, Number(target_intensity_percent)]);

    await logAlertAction(client, {
      eventId, userId, ipAddress, action: 'lighting_command_from_alert',
      description: reason,
      metadata: { lighting_command_id: rows[0].lighting_command_id, target_intensity_percent: Number(target_intensity_percent) }
    });

    return { event_id: eventId, lighting_command_id: rows[0].lighting_command_id };
  });
}

export async function getAlertAudit(eventId, query = {}) {
  const client = await pool.connect();
  try {
    return await listAlertAudit(client, eventId, {
      action: query.action || null,
      from: query.from || null,
      to: query.to || null,
      limit: Number(query.limit) || 100
    });
  } finally { client.release(); }
}

export async function getCatalogs() {
  const client = await pool.connect();
  try {
    const [orgs, severities, statuses, eventTypes, zones, poles, mtTypes] = await Promise.all([
      client.query(`SELECT organization_id, organization_name FROM organizations ORDER BY organization_name`),
      client.query(`SELECT severity_id, severity_code, severity_name, severity_level FROM event_severities ORDER BY severity_level`),
      client.query(`SELECT event_status_id, status_code, status_name FROM event_statuses ORDER BY status_code`),
      client.query(`SELECT event_type_id, event_code, event_name, category, requires_human_review FROM event_types ORDER BY category, event_name`),
      client.query(`SELECT zone_id, organization_id, zone_code, zone_name, zone_type FROM zones ORDER BY zone_name`),
      client.query(`SELECT p.pole_id, p.organization_id, p.pole_code, p.public_label
                      FROM poles p
                     WHERE p.deleted_at IS NULL
                     ORDER BY p.pole_code`),
      client.query(`SELECT maintenance_report_type_id, type_code, type_name FROM maintenance_report_types ORDER BY type_code`)
    ]);
    return {
      organizations: orgs.rows,
      severities: severities.rows,
      statuses: statuses.rows,
      event_types: eventTypes.rows,
      zones: zones.rows,
      poles: poles.rows,
      maintenance_report_types: mtTypes.rows
    };
  } finally {
    client.release();
  }
}

export async function simulateAlert(payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const eventTypeRes = await client.query(`SELECT event_type_id, event_code, requires_human_review FROM event_types WHERE event_code = $1`, [payload.event_code]);
    if (!eventTypeRes.rowCount) { const err = new Error('event_code inválido.'); err.statusCode = 400; throw err; }
    const et = eventTypeRes.rows[0];

    const openStatusId = await getIdByCode(client, 'event_statuses', 'event_status_id', 'status_code', 'open');
    let severityCode = payload.severity_code;
    const rule = applyAlertActionRules({ eventCode: et.event_code, requestedSeverityCode: severityCode, currentSeverityCode: severityCode });
    severityCode = rule.severityCode;

    const severityId = await getIdByCode(client, 'event_severities', 'severity_id', 'severity_code', severityCode);
    if (!severityId || !openStatusId) { const err = new Error('No se encontró severity/status requerido.'); err.statusCode = 400; throw err; }

    const title = payload.title || `${et.event_code} detectado${payload.pole_id ? ` en poste ${payload.pole_id}` : ''}`;
    const metadata = { ...(payload.metadata || {}), source: payload.source || 'simulacion', requires_human_review: rule.requiresHumanReview || et.requires_human_review };

    const ins = await client.query(
      `INSERT INTO system_events (
         organization_id, event_type_id, severity_id, event_status_id, pole_id, zone_id,
         route_session_id, title, description, confidence_percent, risk_score, metadata
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb)
       RETURNING event_id`,
      [payload.organization_id, et.event_type_id, severityId, openStatusId, payload.pole_id || null, payload.zone_id || null,
       payload.route_session_id || null, title, payload.description, payload.confidence_percent ?? null, Number(payload.risk_score ?? 50), JSON.stringify(metadata)]
    );

    await logAlertAction(client, {
      eventId: ins.rows[0].event_id,
      userId,
      ipAddress,
      action: 'alert_created',
      newStatusId: openStatusId,
      newSeverityId: severityId,
      description: payload.description,
      metadata
    });

    return { event_id: ins.rows[0].event_id };
  });
}
