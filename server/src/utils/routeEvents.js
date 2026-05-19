import { createSystemEvent } from './events.js';

/**
 * Crea un system_event ligado a una sesión de ruta.
 */
export async function createRouteEvent(client, {
  organizationId,
  routeSessionId,
  eventCode,
  severityCode = 'info',
  poleId = null,
  zoneId = null,
  title,
  description = null,
  riskScore = 0,
  metadata = {}
}) {
  const evt = await createSystemEvent(client, {
    organizationId,
    eventCode,
    severityCode,
    poleId,
    zoneId,
    title,
    description,
    riskScore,
    metadata: { ...(metadata || {}), route_session_id: routeSessionId }
  });

  if (evt?.event_id && routeSessionId) {
    await client.query(
      `UPDATE system_events SET route_session_id = $2 WHERE event_id = $1`,
      [evt.event_id, routeSessionId]
    );
  }

  return evt;
}
