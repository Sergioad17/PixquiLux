/**
 * Notificaciones simuladas a contactos de confianza.
 * No envía SMS/email/push reales — sólo persiste en la tabla notifications.
 */

async function getCatalogId(client, table, idCol, codeCol, code) {
  const { rows } = await client.query(
    `SELECT ${idCol} AS id FROM ${table} WHERE ${codeCol} = $1`,
    [code]
  );
  return rows[0]?.id ?? null;
}

export async function notifyTrustedContact(client, {
  organizationId,
  eventId = null,
  routeSessionId = null,
  trustedContactId,
  channelCode = 'app',
  statusCode = 'sent',
  subject,
  message
}) {
  if (!trustedContactId) return null;

  const channelId = await getCatalogId(client, 'notification_channels', 'notification_channel_id', 'channel_code', channelCode);
  const statusId = await getCatalogId(client, 'notification_statuses', 'notification_status_id', 'status_code', statusCode);
  if (!channelId || !statusId) throw new Error('Catálogos de notificación incompletos.');

  const { rows } = await client.query(
    `INSERT INTO notifications (
       organization_id, event_id, route_session_id, trusted_contact_id,
       notification_channel_id, notification_status_id, subject, message, sent_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, CASE WHEN $9 = 'sent' THEN now() ELSE NULL END)
     RETURNING notification_id, sent_at`,
    [organizationId, eventId, routeSessionId, trustedContactId, channelId, statusId, subject, message, statusCode]
  );
  return rows[0];
}

export async function listSessionNotifications(client, routeSessionId) {
  const { rows } = await client.query(
    `SELECT n.notification_id, n.subject, n.message, n.sent_at, n.created_at,
            tc.contact_name, tc.relationship,
            nc.channel_code, ns.status_code
       FROM notifications n
       LEFT JOIN trusted_contacts tc ON tc.trusted_contact_id = n.trusted_contact_id
       JOIN notification_channels nc ON nc.notification_channel_id = n.notification_channel_id
       JOIN notification_statuses ns ON ns.notification_status_id = n.notification_status_id
      WHERE n.route_session_id = $1
      ORDER BY n.created_at DESC`,
    [routeSessionId]
  );
  return rows;
}
