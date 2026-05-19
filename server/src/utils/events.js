import { createSystemAuditLog } from './systemAudit.js';

/**
 * Helpers para registrar system_events con catálogos.
 */

async function getEventTypeId(client, eventCode) {
  const { rows } = await client.query(
    `SELECT event_type_id FROM event_types WHERE event_code = $1`,
    [eventCode]
  );
  return rows[0]?.event_type_id ?? null;
}

async function getSeverityId(client, severityCode) {
  const { rows } = await client.query(
    `SELECT severity_id FROM event_severities WHERE severity_code = $1`,
    [severityCode]
  );
  return rows[0]?.severity_id ?? null;
}

async function getEventStatusId(client, statusCode) {
  const { rows } = await client.query(
    `SELECT event_status_id FROM event_statuses WHERE status_code = $1`,
    [statusCode]
  );
  return rows[0]?.event_status_id ?? null;
}

export async function createSystemEvent(client, {
  organizationId,
  eventCode,
  severityCode = 'info',
  statusCode = 'open',
  poleId = null,
  zoneId = null,
  sourceDeviceId = null,
  title,
  description = null,
  riskScore = 0,
  metadata = {},
  ipAddress = null
}) {
  const eventTypeId = await getEventTypeId(client, eventCode);
  const severityId = await getSeverityId(client, severityCode);
  const eventStatusId = await getEventStatusId(client, statusCode);

  if (!eventTypeId) throw new Error(`event_types: código desconocido "${eventCode}"`);
  if (!severityId) throw new Error(`event_severities: código desconocido "${severityCode}"`);
  if (!eventStatusId) throw new Error(`event_statuses: código desconocido "${statusCode}"`);

  const result = await client.query(
    `INSERT INTO system_events (
       organization_id, event_type_id, severity_id, event_status_id,
       pole_id, zone_id, source_device_id, title, description,
       risk_score, occurred_at, metadata
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, now(), $11::jsonb)
     RETURNING event_id, occurred_at`,
    [
      organizationId, eventTypeId, severityId, eventStatusId,
      poleId, zoneId, sourceDeviceId, title, description,
      riskScore, JSON.stringify(metadata || {})
    ]
  );
  const event = result.rows[0];

  await createSystemAuditLog({
    organization_id: organizationId,
    module_name: metadata?.module || 'eventos',
    action: metadata?.action || 'event_created',
    entity_type: 'system_event',
    entity_id: event.event_id,
    pole_id: poleId,
    zone_id: zoneId,
    event_id: event.event_id,
    description: description || title,
    new_data: {
      event_code: eventCode,
      severity_code: severityCode,
      status_code: statusCode,
      risk_score: riskScore
    },
    metadata,
    source: metadata?.source || (metadata?.action === 'simulation' ? 'simulation' : 'system'),
    ip_address: ipAddress
  }, { client });

  return event;
}

export async function listPoleEvents(client, poleId, { limit = 50 } = {}) {
  const { rows } = await client.query(
    `SELECT e.event_id, e.title, e.description, e.risk_score,
            e.occurred_at, e.resolved_at, e.metadata,
            et.event_code, et.event_name, et.category,
            es.severity_code, es.severity_name, es.severity_level,
            est.status_code AS event_status_code, est.status_name AS event_status_name
       FROM system_events e
       JOIN event_types et ON et.event_type_id = e.event_type_id
       JOIN event_severities es ON es.severity_id = e.severity_id
       JOIN event_statuses est ON est.event_status_id = e.event_status_id
      WHERE e.pole_id = $1
      ORDER BY e.occurred_at DESC
      LIMIT $2`,
    [poleId, limit]
  );
  return rows;
}
