/**
 * Helpers para emitir `system_events` ligados a un mantenimiento. Esto sirve
 * para que el módulo de Bitácora/Alertas tenga rastro cuando se abre o se
 * cierra una orden de trabajo desde Mantenimiento.
 */
async function getIdByCode(client, table, idCol, codeCol, code) {
  const { rows } = await client.query(`SELECT ${idCol} AS id FROM ${table} WHERE ${codeCol} = $1`, [code]);
  return rows[0]?.id ?? null;
}

const MAINTENANCE_EVENT_CODE = 'maintenance_event';

async function ensureMaintenanceEventType(client) {
  const existing = await getIdByCode(client, 'event_types', 'event_type_id', 'event_code', MAINTENANCE_EVENT_CODE);
  if (existing) return existing;
  const { rows } = await client.query(
    `INSERT INTO event_types (event_code, event_name, category, requires_human_review, description)
     VALUES ($1, $2, 'mantenimiento', false, 'Registro automático del módulo de Mantenimiento.')
     ON CONFLICT (event_code) DO UPDATE SET event_name = EXCLUDED.event_name
     RETURNING event_type_id`,
    [MAINTENANCE_EVENT_CODE, 'Reporte de mantenimiento']
  );
  return rows[0].event_type_id;
}

function severityFromPriority(priority) {
  const p = Number(priority) || 3;
  if (p >= 5) return 'critical';
  if (p >= 4) return 'high';
  if (p >= 3) return 'medium';
  if (p >= 2) return 'low';
  return 'info';
}

/**
 * Inserta un `system_events` de categoría "mantenimiento". Devuelve event_id.
 * Si la organización no tiene los catálogos esperados, devuelve null sin lanzar.
 */
export async function createMaintenanceEvent(client, {
  organizationId,
  poleId = null,
  zoneId = null,
  reportId,
  priority,
  title,
  description,
  metadata = {}
}) {
  if (!organizationId || !reportId) return null;

  const eventTypeId = await ensureMaintenanceEventType(client);
  const severityCode = severityFromPriority(priority);
  const severityId   = await getIdByCode(client, 'event_severities', 'severity_id', 'severity_code', severityCode);
  const statusId     = await getIdByCode(client, 'event_statuses',   'event_status_id', 'status_code', 'open');
  if (!eventTypeId || !severityId || !statusId) return null;

  const finalMeta = { ...metadata, maintenance_report_id: reportId, module: 'mantenimiento' };
  const { rows } = await client.query(
    `INSERT INTO system_events
        (organization_id, event_type_id, severity_id, event_status_id, pole_id, zone_id,
         title, description, risk_score, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)
     RETURNING event_id`,
    [
      organizationId, eventTypeId, severityId, statusId, poleId, zoneId,
      title, description, Math.min(100, (Number(priority) || 3) * 20),
      JSON.stringify(finalMeta)
    ]
  );
  return rows[0].event_id;
}

/**
 * Cierra un `system_events` previamente creado desde mantenimiento.
 */
export async function closeMaintenanceEvent(client, eventId) {
  if (!eventId) return;
  const resolvedId = await getIdByCode(client, 'event_statuses', 'event_status_id', 'status_code', 'resolved');
  if (!resolvedId) return;
  await client.query(
    `UPDATE system_events
        SET event_status_id = $2,
            resolved_at = COALESCE(resolved_at, now())
      WHERE event_id = $1`,
    [eventId, resolvedId]
  );
}
