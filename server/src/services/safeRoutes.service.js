import { pool, withTransaction } from '../db/pool.js';
import { calculateSafeRoute } from './dijkstra.service.js';
import { logRouteAction, listRouteAudit } from '../utils/routeAudit.js';
import { createRouteEvent } from '../utils/routeEvents.js';
import { notifyTrustedContact, listSessionNotifications } from '../utils/routeNotifications.js';

/* =========================================================
 * Helpers
 * ========================================================= */

async function getStatusId(client, code) {
  const { rows } = await client.query(
    `SELECT route_session_status_id FROM route_session_statuses WHERE status_code = $1`,
    [code]
  );
  return rows[0]?.route_session_status_id ?? null;
}

async function getActiveTrustedContact(client, userId) {
  const { rows } = await client.query(
    `SELECT trusted_contact_id, contact_name, relationship, phone, email
       FROM trusted_contacts
      WHERE user_id = $1 AND is_active = true
      ORDER BY trusted_contact_id
      LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

/* =========================================================
 * Catálogos
 * ========================================================= */

export async function getCatalogs() {
  const client = await pool.connect();
  try {
    const [orgs, nodes, statuses, users, contacts] = await Promise.all([
      client.query(`SELECT organization_id, organization_name FROM organizations ORDER BY organization_name`),
      client.query(
        `SELECT route_node_id, organization_id, zone_id, pole_id, node_code, node_name,
                latitude, longitude, is_monitored, is_active
           FROM route_nodes
          WHERE is_active = true
          ORDER BY node_name`
      ),
      client.query(`SELECT route_session_status_id, status_code, status_name
                      FROM route_session_statuses ORDER BY status_code`),
      client.query(`SELECT u.user_id, u.organization_id, u.full_name, u.email
                      FROM users u
                      JOIN user_statuses us ON us.user_status_id = u.user_status_id
                     WHERE us.status_code = 'active' AND u.deleted_at IS NULL
                     ORDER BY u.full_name`),
      client.query(`SELECT tc.trusted_contact_id, tc.user_id, tc.contact_name, tc.relationship,
                           tc.phone, tc.email, tc.is_active
                      FROM trusted_contacts tc
                     WHERE tc.is_active = true
                     ORDER BY tc.contact_name`)
    ]);
    return {
      organizations: orgs.rows,
      nodes: nodes.rows.map((n) => ({ ...n, latitude: Number(n.latitude), longitude: Number(n.longitude) })),
      statuses: statuses.rows,
      users: users.rows,
      trusted_contacts: contacts.rows
    };
  } finally {
    client.release();
  }
}

export async function createTrustedContact(payload) {
  const { rows } = await pool.query(
    `INSERT INTO trusted_contacts (
       user_id, contact_name, relationship, phone, email,
       can_receive_route_alerts, can_receive_emergency_alerts, is_active
     ) VALUES ($1,$2,$3,$4,$5,$6,$7, true)
     RETURNING trusted_contact_id, user_id, contact_name, relationship, phone, email,
               can_receive_route_alerts, can_receive_emergency_alerts, is_active`,
    [
      payload.user_id,
      payload.contact_name,
      payload.relationship || null,
      payload.phone || null,
      payload.email || null,
      payload.can_receive_route_alerts !== false,
      payload.can_receive_emergency_alerts !== false
    ]
  );
  return rows[0];
}

export async function listNodes(organizationId) {
  const { rows } = await pool.query(
    `SELECT rn.route_node_id, rn.organization_id, rn.zone_id, rn.pole_id,
            rn.node_code, rn.node_name, rn.latitude, rn.longitude,
            rn.is_monitored, rn.is_active,
            p.pole_code, ps.status_code AS pole_status_code,
            z.zone_name
       FROM route_nodes rn
       LEFT JOIN poles p ON p.pole_id = rn.pole_id AND p.deleted_at IS NULL
       LEFT JOIN pole_statuses ps ON ps.pole_status_id = p.pole_status_id
       LEFT JOIN zones z ON z.zone_id = rn.zone_id
      WHERE ($1::int IS NULL OR rn.organization_id = $1)
        AND rn.is_active = true
      ORDER BY rn.node_name`,
    [organizationId || null]
  );
  return rows.map((r) => ({ ...r, latitude: Number(r.latitude), longitude: Number(r.longitude) }));
}

export async function listEdges(organizationId) {
  const { rows } = await pool.query(
    `SELECT route_edge_id, organization_id, origin_node_id, destination_node_id,
            distance_m, average_time_sec, base_risk_score, is_monitored, is_active
       FROM route_edges
      WHERE ($1::int IS NULL OR organization_id = $1)
        AND is_active = true`,
    [organizationId || null]
  );
  return rows.map((r) => ({
    ...r,
    distance_m: Number(r.distance_m),
    base_risk_score: Number(r.base_risk_score)
  }));
}

/* =========================================================
 * Cálculo de ruta
 * ========================================================= */

export async function calculateRoute(payload, { userId = null } = {}) {
  return calculateSafeRoute({
    organizationId: Number(payload.organization_id),
    originNodeId: Number(payload.origin_node_id),
    destinationNodeId: Number(payload.destination_node_id),
    preference: payload.preference || 'balanced',
    avoidUnmonitored: !!payload.avoid_unmonitored,
    onlyActivePoles: !!payload.only_active_poles
  }).then((result) => ({ ...result, requested_by_user_id: userId }));
}

/* =========================================================
 * Sesiones
 * ========================================================= */

export async function startSession(payload, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const statusActiveId = await getStatusId(client, 'active');
    if (!statusActiveId) {
      const err = new Error('Catálogo route_session_statuses no tiene "active".');
      err.statusCode = 500;
      throw err;
    }

    const sessionInsert = await client.query(
      `INSERT INTO route_sessions (
         organization_id, user_id, origin_node_id, destination_node_id,
         route_session_status_id, estimated_distance_m, estimated_time_sec,
         safety_score, started_at, estimated_arrival_at, last_safe_node_id
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now(), now() + ($7 || ' seconds')::interval, $3)
       RETURNING route_session_id, started_at, estimated_arrival_at`,
      [
        payload.organization_id,
        payload.user_id,
        payload.origin_node_id,
        payload.destination_node_id,
        statusActiveId,
        Math.round(Number(payload.total_distance_m) || 0),
        Math.round(Number(payload.total_time_sec) || 0),
        Math.round(Number(payload.safety_score) || 0)
      ]
    );

    const sessionId = sessionInsert.rows[0].route_session_id;
    const path = Array.isArray(payload.path) ? payload.path : [];
    const edgesByPair = await loadEdgesByPair(client, payload.organization_id, path);

    for (let i = 0; i < path.length; i++) {
      const nodeId = Number(path[i]);
      const edgeId = i > 0 ? edgesByPair.get(`${path[i - 1]}-${nodeId}`) || null : null;
      await client.query(
        `INSERT INTO route_session_steps (route_session_id, step_order, route_node_id, route_edge_id)
         VALUES ($1, $2, $3, $4)`,
        [sessionId, i + 1, nodeId, edgeId]
      );
    }

    const evt = await createRouteEvent(client, {
      organizationId: payload.organization_id,
      routeSessionId: sessionId,
      eventCode: 'maintenance_required',
      severityCode: 'info',
      title: `Trayecto iniciado #${sessionId}`,
      description: `Ruta con ${path.length} nodos. Safety ${payload.safety_score ?? 0}.`,
      metadata: { action: 'route_started', preference: payload.preference }
    });

    await logRouteAction(client, {
      routeSessionId: sessionId,
      userId,
      action: 'route_started',
      newData: {
        origin_node_id: payload.origin_node_id,
        destination_node_id: payload.destination_node_id,
        path,
        safety_score: payload.safety_score
      },
      description: 'Trayecto iniciado'
    });

    return {
      route_session_id: sessionId,
      started_at: sessionInsert.rows[0].started_at,
      estimated_arrival_at: sessionInsert.rows[0].estimated_arrival_at,
      event_id: evt?.event_id
    };
  });
}

async function loadEdgesByPair(client, organizationId, path) {
  if (path.length < 2) return new Map();
  const { rows } = await client.query(
    `SELECT route_edge_id, origin_node_id, destination_node_id
       FROM route_edges
      WHERE organization_id = $1`,
    [organizationId]
  );
  const map = new Map();
  for (const e of rows) {
    map.set(`${e.origin_node_id}-${e.destination_node_id}`, e.route_edge_id);
  }
  return map;
}

export async function getSession(sessionId) {
  const client = await pool.connect();
  try {
    const baseRes = await client.query(
      `SELECT s.route_session_id, s.organization_id, s.user_id,
              s.origin_node_id, s.destination_node_id,
              s.estimated_distance_m, s.estimated_time_sec, s.safety_score,
              s.started_at, s.estimated_arrival_at, s.finished_at, s.last_safe_node_id,
              rss.status_code, rss.status_name,
              u.full_name AS user_name,
              orig.node_code AS origin_code, orig.node_name AS origin_name,
              dest.node_code AS destination_code, dest.node_name AS destination_name
         FROM route_sessions s
         JOIN route_session_statuses rss ON rss.route_session_status_id = s.route_session_status_id
         LEFT JOIN users u ON u.user_id = s.user_id
         LEFT JOIN route_nodes orig ON orig.route_node_id = s.origin_node_id
         LEFT JOIN route_nodes dest ON dest.route_node_id = s.destination_node_id
        WHERE s.route_session_id = $1`,
      [sessionId]
    );
    if (!baseRes.rowCount) return null;
    const session = baseRes.rows[0];

    const [stepsRes, locationsRes, audit, notifications, events] = await Promise.all([
      client.query(
        `SELECT s.step_order, s.route_node_id, s.route_edge_id, s.expected_arrival_at, s.reached_at,
                n.node_code, n.node_name, n.latitude, n.longitude, n.is_monitored,
                n.pole_id, p.pole_code,
                z.zone_name
           FROM route_session_steps s
           JOIN route_nodes n ON n.route_node_id = s.route_node_id
           LEFT JOIN poles p ON p.pole_id = n.pole_id
           LEFT JOIN zones z ON z.zone_id = n.zone_id
          WHERE s.route_session_id = $1
          ORDER BY s.step_order`,
        [sessionId]
      ),
      client.query(
        `SELECT route_location_update_id, latitude, longitude,
                distance_from_route_m, is_outside_monitored_area, collected_at
           FROM route_location_updates
          WHERE route_session_id = $1
          ORDER BY collected_at DESC
          LIMIT 50`,
        [sessionId]
      ),
      listRouteAudit(client, sessionId, { limit: 100 }),
      listSessionNotifications(client, sessionId),
      client.query(
        `SELECT e.event_id, e.title, e.description, e.occurred_at, e.risk_score,
                et.event_code, et.event_name, et.category,
                es.severity_code, es.severity_name,
                est.status_code AS event_status_code
           FROM system_events e
           JOIN event_types et ON et.event_type_id = e.event_type_id
           JOIN event_severities es ON es.severity_id = e.severity_id
           JOIN event_statuses est ON est.event_status_id = e.event_status_id
          WHERE e.route_session_id = $1
          ORDER BY e.occurred_at DESC`,
        [sessionId]
      )
    ]);

    return {
      ...session,
      estimated_distance_m: Number(session.estimated_distance_m),
      safety_score: Number(session.safety_score),
      steps: stepsRes.rows.map((s) => ({
        ...s,
        latitude: Number(s.latitude),
        longitude: Number(s.longitude)
      })),
      location_updates: locationsRes.rows.map((l) => ({
        ...l,
        latitude: Number(l.latitude),
        longitude: Number(l.longitude)
      })),
      audit,
      notifications,
      events: events.rows
    };
  } finally {
    client.release();
  }
}

/* =========================================================
 * Actualización de ubicación
 * ========================================================= */

export async function updateLocation(sessionId, payload, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const sessRes = await client.query(
      `SELECT s.route_session_id, s.organization_id, s.user_id, s.last_safe_node_id, s.estimated_time_sec, s.started_at,
              rss.status_code
         FROM route_sessions s
         JOIN route_session_statuses rss ON rss.route_session_status_id = s.route_session_status_id
        WHERE s.route_session_id = $1`,
      [sessionId]
    );
    if (!sessRes.rowCount) {
      const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err;
    }
    const session = sessRes.rows[0];

    const isOutside = !!payload.is_outside_monitored_area;
    const distance = Math.max(0, Number(payload.distance_from_route_m) || 0);

    await client.query(
      `INSERT INTO route_location_updates (
         route_session_id, latitude, longitude, distance_from_route_m, is_outside_monitored_area, collected_at
       ) VALUES ($1,$2,$3,$4,$5, now())`,
      [sessionId, Number(payload.latitude), Number(payload.longitude), distance, isOutside]
    );

    // Si manda reached_node_id, marcar paso alcanzado y actualizar last_safe_node_id
    if (payload.reached_node_id) {
      const reachedId = Number(payload.reached_node_id);
      await client.query(
        `UPDATE route_session_steps SET reached_at = now()
          WHERE route_session_id = $1 AND route_node_id = $2 AND reached_at IS NULL`,
        [sessionId, reachedId]
      );
      const monRes = await client.query(
        `SELECT is_monitored FROM route_nodes WHERE route_node_id = $1`,
        [reachedId]
      );
      if (monRes.rows[0]?.is_monitored) {
        await client.query(
          `UPDATE route_sessions SET last_safe_node_id = $1 WHERE route_session_id = $2`,
          [reachedId, sessionId]
        );
      }
      await logRouteAction(client, {
        routeSessionId: sessionId,
        userId,
        action: 'reached_node',
        newData: { node_id: reachedId },
        description: 'Paso alcanzado'
      });
    }

    if (isOutside) {
      await createRouteEvent(client, {
        organizationId: session.organization_id,
        routeSessionId: sessionId,
        eventCode: 'unmonitored_area',
        severityCode: 'medium',
        title: `Trayecto #${sessionId} entró a zona no monitoreada`,
        description: payload.note || 'Salida de área monitoreada',
        metadata: { latitude: payload.latitude, longitude: payload.longitude }
      });
      await logRouteAction(client, {
        routeSessionId: sessionId,
        userId,
        action: 'unmonitored_area_detected',
        newData: { distance_from_route_m: distance },
        description: 'Entró a zona no monitoreada'
      });
    } else if (distance > 50) {
      await createRouteEvent(client, {
        organizationId: session.organization_id,
        routeSessionId: sessionId,
        eventCode: 'route_deviation',
        severityCode: 'low',
        title: `Trayecto #${sessionId} se desvió de la ruta`,
        description: `Distancia desde ruta: ${distance.toFixed(1)} m`,
        metadata: { distance_from_route_m: distance }
      });
      await logRouteAction(client, {
        routeSessionId: sessionId,
        userId,
        action: 'route_deviation',
        newData: { distance_from_route_m: distance },
        description: 'Salida de ruta detectada'
      });
    }

    // Detección de retraso
    const elapsedSec = Math.max(0, Math.round((Date.now() - new Date(session.started_at).getTime()) / 1000));
    const delayThreshold = Math.max(Number(session.estimated_time_sec) * 1.3, Number(session.estimated_time_sec) + 180);
    const delayed = elapsedSec > delayThreshold;
    if (delayed) {
      await logRouteAction(client, {
        routeSessionId: sessionId,
        userId,
        action: 'delay_detected',
        newData: { elapsed_sec: elapsedSec, threshold_sec: delayThreshold },
        description: 'Retraso detectado'
      });
    }

    return { route_session_id: sessionId, delayed, elapsed_sec: elapsedSec, delay_threshold_sec: delayThreshold };
  });
}

/* =========================================================
 * Check-in
 * ========================================================= */

export async function checkIn(sessionId, payload, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const sessRes = await client.query(
      `SELECT s.route_session_id, s.organization_id, s.user_id,
              rss.status_code
         FROM route_sessions s
         JOIN route_session_statuses rss ON rss.route_session_status_id = s.route_session_status_id
        WHERE s.route_session_id = $1`,
      [sessionId]
    );
    if (!sessRes.rowCount) { const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err; }
    const session = sessRes.rows[0];
    const { response, note } = payload;

    if (response === 'ok') {
      await createRouteEvent(client, {
        organizationId: session.organization_id,
        routeSessionId: sessionId,
        eventCode: 'maintenance_required',
        severityCode: 'info',
        title: `Usuario confirma "Estoy bien" en trayecto #${sessionId}`,
        description: note || null,
        metadata: { action: 'check_in_ok' }
      });
      await logRouteAction(client, {
        routeSessionId: sessionId, userId,
        action: 'check_in_ok',
        description: note || 'Usuario confirma estar bien'
      });
      return { route_session_id: sessionId, response };
    }

    if (response === 'need_help') {
      return emergencyInternal(client, sessionId, session, { reason: note || 'Solicitada desde check-in', userId });
    }

    if (response === 'route_changed') {
      await logRouteAction(client, {
        routeSessionId: sessionId, userId,
        action: 'route_change_requested',
        description: note || 'Usuario solicita recalcular ruta'
      });
      return { route_session_id: sessionId, response };
    }

    if (response === 'cancel') {
      return cancelInternal(client, sessionId, session, { reason: note || 'Cancelado desde check-in', userId });
    }

    return { route_session_id: sessionId, response };
  });
}

/* =========================================================
 * Emergencia
 * ========================================================= */

async function emergencyInternal(client, sessionId, session, { reason, userId }) {
  const statusAlertId = await getStatusId(client, 'alert');

  if (statusAlertId) {
    await client.query(
      `UPDATE route_sessions SET route_session_status_id = $1 WHERE route_session_id = $2`,
      [statusAlertId, sessionId]
    );
  }

  // Último poste seguro
  let lastSafePoleId = null;
  if (session.last_safe_node_id) {
    const polRes = await client.query(
      `SELECT pole_id FROM route_nodes WHERE route_node_id = $1`,
      [session.last_safe_node_id]
    );
    lastSafePoleId = polRes.rows[0]?.pole_id || null;
  }

  const evt = await createRouteEvent(client, {
    organizationId: session.organization_id,
    routeSessionId: sessionId,
    eventCode: 'help_button_pressed',
    severityCode: 'critical',
    poleId: lastSafePoleId,
    title: `Emergencia activada en trayecto #${sessionId}`,
    description: reason || 'Usuario solicita ayuda',
    riskScore: 95,
    metadata: { action: 'route_emergency' }
  });

  // Subir luz al 100% en poste seguro + poste origen
  if (lastSafePoleId) {
    await client.query(
      `INSERT INTO lighting_commands (pole_id, requested_by_event_id, target_intensity_percent, reason, command_status, issued_at, applied_at)
       VALUES ($1, $2, 100, $3, 'aplicado', now(), now())`,
      [lastSafePoleId, evt.event_id, `Emergencia trayecto #${sessionId}`]
    );
    await client.query(
      `UPDATE pole_current_state SET light_intensity_percent = 100, updated_at = now()
        WHERE pole_id = $1`,
      [lastSafePoleId]
    );
  }

  // Notificar contacto de confianza simulado
  const contact = session.user_id ? await getActiveTrustedContact(client, session.user_id) : null;
  if (contact) {
    await notifyTrustedContact(client, {
      organizationId: session.organization_id,
      eventId: evt.event_id,
      routeSessionId: sessionId,
      trustedContactId: contact.trusted_contact_id,
      channelCode: 'app',
      statusCode: 'sent',
      subject: `Emergencia PixquiLux trayecto #${sessionId}`,
      message: `Se activó el botón de emergencia. Último poste seguro: ${lastSafePoleId ?? 'N/A'}. Acciones tomadas: iluminación al 100% y alerta crítica registrada.`
    });
    await logRouteAction(client, {
      routeSessionId: sessionId, userId,
      action: 'trusted_contact_notified',
      newData: { trusted_contact_id: contact.trusted_contact_id, channel: 'app' },
      description: `Notificación simulada a ${contact.contact_name}`
    });
  }

  await logRouteAction(client, {
    routeSessionId: sessionId, userId,
    action: 'emergency_activated',
    newData: { event_id: evt.event_id, reason },
    description: reason || 'Emergencia activada'
  });

  return {
    route_session_id: sessionId,
    event_id: evt.event_id,
    notified_contact: contact?.contact_name || null,
    last_safe_pole_id: lastSafePoleId
  };
}

export async function emergency(sessionId, payload = {}, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const sessRes = await client.query(
      `SELECT route_session_id, organization_id, user_id, last_safe_node_id
         FROM route_sessions WHERE route_session_id = $1`,
      [sessionId]
    );
    if (!sessRes.rowCount) { const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err; }
    return emergencyInternal(client, sessionId, sessRes.rows[0], { reason: payload.reason || null, userId });
  });
}

/* =========================================================
 * Recalcular ruta
 * ========================================================= */

export async function recalculate(sessionId, payload = {}, { userId = null } = {}) {
  const sess = await pool.query(
    `SELECT organization_id, last_safe_node_id, destination_node_id
       FROM route_sessions WHERE route_session_id = $1`,
    [sessionId]
  );
  if (!sess.rowCount) {
    const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err;
  }
  const s = sess.rows[0];
  const origin = payload.origin_node_id ? Number(payload.origin_node_id) : s.last_safe_node_id;
  const destination = payload.destination_node_id ? Number(payload.destination_node_id) : s.destination_node_id;

  const result = await calculateSafeRoute({
    organizationId: s.organization_id,
    originNodeId: origin,
    destinationNodeId: destination,
    preference: payload.preference || 'safest',
    avoidUnmonitored: payload.avoid_unmonitored ?? true,
    onlyActivePoles: payload.only_active_poles ?? false
  });

  await withTransaction(async (client) => {
    await logRouteAction(client, {
      routeSessionId: sessionId, userId,
      action: 'route_recalculated',
      newData: { origin, destination, preference: payload.preference || 'safest' },
      description: payload.reason || 'Ruta recalculada'
    });
  });

  return result;
}

/* =========================================================
 * Finalizar
 * ========================================================= */

export async function finish(sessionId, payload = {}, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const sessRes = await client.query(
      `SELECT s.organization_id, s.user_id, s.started_at, s.estimated_time_sec
         FROM route_sessions s WHERE s.route_session_id = $1`,
      [sessionId]
    );
    if (!sessRes.rowCount) { const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err; }
    const session = sessRes.rows[0];

    const completedId = await getStatusId(client, 'completed');
    if (!completedId) {
      const err = new Error('Estado completed no configurado.'); err.statusCode = 500; throw err;
    }

    await client.query(
      `UPDATE route_sessions
          SET route_session_status_id = $1, finished_at = now()
        WHERE route_session_id = $2`,
      [completedId, sessionId]
    );

    const actualSec = Math.max(0, Math.round((Date.now() - new Date(session.started_at).getTime()) / 1000));

    await createRouteEvent(client, {
      organizationId: session.organization_id,
      routeSessionId: sessionId,
      eventCode: 'maintenance_required',
      severityCode: 'info',
      title: `Trayecto #${sessionId} finalizado`,
      description: payload.note || 'Llegada confirmada por el usuario',
      metadata: { action: 'route_finished', actual_time_sec: actualSec }
    });

    if (payload.notify_contact && session.user_id) {
      const contact = await getActiveTrustedContact(client, session.user_id);
      if (contact) {
        await notifyTrustedContact(client, {
          organizationId: session.organization_id,
          routeSessionId: sessionId,
          trustedContactId: contact.trusted_contact_id,
          channelCode: 'app',
          statusCode: 'sent',
          subject: `Llegada confirmada trayecto #${sessionId}`,
          message: 'El usuario llegó a su destino. Notificación simulada.'
        });
      }
    }

    await logRouteAction(client, {
      routeSessionId: sessionId, userId,
      action: 'route_finished',
      newData: { actual_time_sec: actualSec },
      description: payload.note || 'Trayecto finalizado'
    });

    return { route_session_id: sessionId, actual_time_sec: actualSec };
  });
}

/* =========================================================
 * Cancelar
 * ========================================================= */

async function cancelInternal(client, sessionId, session, { reason, userId }) {
  const cancelledId = await getStatusId(client, 'cancelled');
  if (cancelledId) {
    await client.query(
      `UPDATE route_sessions SET route_session_status_id = $1, finished_at = now()
        WHERE route_session_id = $2`,
      [cancelledId, sessionId]
    );
  }
  await createRouteEvent(client, {
    organizationId: session.organization_id,
    routeSessionId: sessionId,
    eventCode: 'maintenance_required',
    severityCode: 'low',
    title: `Trayecto #${sessionId} cancelado`,
    description: reason || 'Cancelado por el usuario',
    metadata: { action: 'route_cancelled', reason }
  });
  await logRouteAction(client, {
    routeSessionId: sessionId, userId,
    action: 'route_cancelled',
    newData: { reason },
    description: reason || 'Trayecto cancelado'
  });
  return { route_session_id: sessionId, cancelled: true };
}

export async function cancel(sessionId, payload = {}, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const sessRes = await client.query(
      `SELECT route_session_id, organization_id, user_id FROM route_sessions WHERE route_session_id = $1`,
      [sessionId]
    );
    if (!sessRes.rowCount) { const err = new Error('Sesión no encontrada.'); err.statusCode = 404; throw err; }
    return cancelInternal(client, sessionId, sessRes.rows[0], { reason: payload.reason || null, userId });
  });
}

/* =========================================================
 * Trazabilidad / Historial / Resumen
 * ========================================================= */

export async function getAudit(sessionId, { limit = 200 } = {}) {
  const client = await pool.connect();
  try {
    return await listRouteAudit(client, sessionId, { limit });
  } finally {
    client.release();
  }
}

export async function getHistory(filters = {}) {
  const params = [];
  const where = [];

  if (filters.organization_id) {
    params.push(Number(filters.organization_id));
    where.push(`s.organization_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`rss.status_code = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    where.push(`s.started_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    where.push(`s.started_at <= $${params.length}`);
  }
  if (filters.origin_node_id) {
    params.push(Number(filters.origin_node_id));
    where.push(`s.origin_node_id = $${params.length}`);
  }
  if (filters.destination_node_id) {
    params.push(Number(filters.destination_node_id));
    where.push(`s.destination_node_id = $${params.length}`);
  }
  if (filters.risk) {
    if (filters.risk === 'bajo')      where.push(`s.safety_score >= 80`);
    else if (filters.risk === 'medio') where.push(`s.safety_score BETWEEN 60 AND 79`);
    else if (filters.risk === 'alto')  where.push(`s.safety_score BETWEEN 40 AND 59`);
    else if (filters.risk === 'critico') where.push(`s.safety_score < 40`);
  }

  const { rows } = await pool.query(
    `SELECT s.route_session_id, s.organization_id, s.user_id,
            s.origin_node_id, s.destination_node_id,
            s.estimated_distance_m, s.estimated_time_sec, s.safety_score,
            s.started_at, s.finished_at,
            rss.status_code, rss.status_name,
            u.full_name AS user_name,
            o.node_name AS origin_name, d.node_name AS destination_name,
            EXTRACT(EPOCH FROM (COALESCE(s.finished_at, now()) - s.started_at))::int AS elapsed_sec
       FROM route_sessions s
       JOIN route_session_statuses rss ON rss.route_session_status_id = s.route_session_status_id
       LEFT JOIN users u ON u.user_id = s.user_id
       LEFT JOIN route_nodes o ON o.route_node_id = s.origin_node_id
       LEFT JOIN route_nodes d ON d.route_node_id = s.destination_node_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY s.started_at DESC
      LIMIT 200`,
    params
  );
  return rows.map((r) => ({
    ...r,
    estimated_distance_m: Number(r.estimated_distance_m),
    safety_score: Number(r.safety_score)
  }));
}

export async function getSummary(filters = {}) {
  const params = [];
  const where = ['1=1'];
  if (filters.organization_id) {
    params.push(Number(filters.organization_id));
    where.push(`s.organization_id = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int                                                                                AS total,
       COUNT(*) FILTER (WHERE rss.status_code = 'active')::int                                      AS active,
       COUNT(*) FILTER (WHERE rss.status_code = 'completed' AND s.finished_at::date = CURRENT_DATE)::int AS finished_today,
       COUNT(*) FILTER (WHERE rss.status_code = 'waiting_confirmation')::int                        AS waiting_confirmation,
       COUNT(*) FILTER (WHERE rss.status_code = 'alert')::int                                       AS alert,
       COUNT(*) FILTER (WHERE rss.status_code = 'cancelled')::int                                   AS cancelled,
       COUNT(*) FILTER (WHERE s.safety_score < 60)::int                                             AS warnings,
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM route_location_updates rlu
          WHERE rlu.route_session_id = s.route_session_id AND rlu.is_outside_monitored_area = true
       ))::int                                                                                       AS unmonitored_detected,
       COUNT(*) FILTER (WHERE rss.status_code = 'completed' AND EXISTS (
         SELECT 1 FROM route_audit_logs ral
          WHERE ral.route_session_id = s.route_session_id AND ral.action = 'check_in_ok'
       ))::int                                                                                       AS confirmed_arrivals
     FROM route_sessions s
     JOIN route_session_statuses rss ON rss.route_session_status_id = s.route_session_status_id
    WHERE ${where.join(' AND ')}`,
    params
  );
  return rows[0] || {};
}
