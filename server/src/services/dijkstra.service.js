import { pool } from '../db/pool.js';

/**
 * Dijkstra de ruta segura.
 *
 *  costo_total = distancia + penalización_por_riesgo
 *
 *  Penalizaciones (sobre el nodo destino del edge):
 *    +0   poste activo
 *    +20  poste con baja iluminación
 *    +80  poste apagado / con falla
 *    +60  poste sin comunicación
 *    +150 zona no monitoreada
 *    +100 alerta activa en zona
 *    +200 alerta crítica cercana
 *    +50  baja iluminación recurrente
 *    -10  poste inteligente activo cercano (bonus)
 *    -10  zona con buena iluminación (bonus)
 */

const PENALTY = {
  status_active: 0,
  status_low_light: 20,
  status_failure: 80,
  status_offline: 60,
  unmonitored: 150,
  zone_active_alert: 100,
  zone_critical_alert: 200,
  recurrent_low_light: 50,
  smart_active_bonus: -10,
  well_lit_bonus: -10
};

async function fetchGraph(client, organizationId) {
  const [nodesRes, edgesRes, statesRes, eventsRes, diagnosticsRes] = await Promise.all([
    client.query(
      `SELECT rn.route_node_id, rn.organization_id, rn.zone_id, rn.pole_id,
              rn.node_code, rn.node_name, rn.latitude, rn.longitude,
              rn.is_monitored, rn.is_active,
              p.pole_code, p.public_label,
              pm.has_camera, pm.has_thermal_vision, pm.has_night_vision, pm.is_gateway,
              ps.status_code AS pole_status_code,
              z.zone_name,
              pcs.light_intensity_percent, pcs.communication_online, pcs.risk_score
         FROM route_nodes rn
         LEFT JOIN poles p ON p.pole_id = rn.pole_id AND p.deleted_at IS NULL
         LEFT JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
         LEFT JOIN pole_statuses ps ON ps.pole_status_id = p.pole_status_id
         LEFT JOIN zones z ON z.zone_id = rn.zone_id
         LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
        WHERE rn.organization_id = $1 AND rn.is_active = true`,
      [organizationId]
    ),
    client.query(
      `SELECT route_edge_id, origin_node_id, destination_node_id,
              distance_m, average_time_sec, base_risk_score, is_monitored
         FROM route_edges
        WHERE organization_id = $1 AND is_active = true`,
      [organizationId]
    ),
    Promise.resolve({ rows: [] }),
    client.query(
      `SELECT e.zone_id, es.severity_code, COUNT(*)::int AS cnt
         FROM system_events e
         JOIN event_severities es ON es.severity_id = e.severity_id
         JOIN event_statuses st ON st.event_status_id = e.event_status_id
        WHERE e.organization_id = $1
          AND st.status_code IN ('open','acknowledged','in_review')
          AND e.zone_id IS NOT NULL
        GROUP BY e.zone_id, es.severity_code`,
      [organizationId]
    ),
    client.query(
      `SELECT zone_id, pole_id, route_penalty
         FROM intelligent_diagnostics
        WHERE organization_id = $1
          AND status IN ('nuevo','en_atencion')
          AND route_penalty > 0`,
      [organizationId]
    )
  ]);

  const alertsByZone = new Map();
  for (const r of eventsRes.rows) {
    if (!alertsByZone.has(r.zone_id)) alertsByZone.set(r.zone_id, { active: 0, critical: 0 });
    const slot = alertsByZone.get(r.zone_id);
    slot.active += r.cnt;
    if (r.severity_code === 'critical') slot.critical += r.cnt;
  }

  const diagnosticPenaltyByZone = new Map();
  const diagnosticPenaltyByPole = new Map();
  for (const d of diagnosticsRes.rows) {
    if (d.zone_id) diagnosticPenaltyByZone.set(d.zone_id, (diagnosticPenaltyByZone.get(d.zone_id) || 0) + Number(d.route_penalty));
    if (d.pole_id) diagnosticPenaltyByPole.set(d.pole_id, (diagnosticPenaltyByPole.get(d.pole_id) || 0) + Number(d.route_penalty));
  }

  return { nodes: nodesRes.rows, edges: edgesRes.rows, alertsByZone, diagnosticPenaltyByZone, diagnosticPenaltyByPole };
}

function computeNodePenalty(node, alertsByZone, diagnosticPenaltyByZone, diagnosticPenaltyByPole) {
  let penalty = 0;
  const reasons = [];

  if (!node.is_monitored) {
    penalty += PENALTY.unmonitored;
    reasons.push('Zona no monitoreada');
  }

  switch (node.pole_status_code) {
    case 'active':       penalty += PENALTY.status_active; break;
    case 'low_light':    penalty += PENALTY.status_low_light; reasons.push('Baja iluminación'); break;
    case 'failure':      penalty += PENALTY.status_failure; reasons.push('Poste con falla'); break;
    case 'offline':      penalty += PENALTY.status_offline; reasons.push('Poste sin comunicación'); break;
    case 'maintenance':  penalty += 40; reasons.push('En mantenimiento'); break;
    case 'disabled':     penalty += 100; reasons.push('Poste deshabilitado'); break;
    default: break;
  }

  if (node.pole_status_code === 'active' && node.has_camera) {
    penalty += PENALTY.smart_active_bonus;
  }
  if (node.light_intensity_percent != null && node.light_intensity_percent >= 70) {
    penalty += PENALTY.well_lit_bonus;
  }
  if (node.communication_online === false) {
    penalty += 30;
  }

  if (node.zone_id && alertsByZone.has(node.zone_id)) {
    const slot = alertsByZone.get(node.zone_id);
    if (slot.critical > 0) {
      penalty += PENALTY.zone_critical_alert;
      reasons.push('Alerta crítica en zona');
    } else if (slot.active > 0) {
      penalty += PENALTY.zone_active_alert;
      reasons.push('Alerta activa en zona');
    }
  }

  if (node.zone_id && diagnosticPenaltyByZone.has(node.zone_id)) {
    penalty += Number(diagnosticPenaltyByZone.get(node.zone_id));
    reasons.push('Diagnóstico activo en zona');
  }
  if (node.pole_id && diagnosticPenaltyByPole.has(node.pole_id)) {
    penalty += Number(diagnosticPenaltyByPole.get(node.pole_id));
    reasons.push('Diagnóstico activo en poste');
  }

  return { penalty, reasons };
}

function reconstructPath(prev, target) {
  const path = [];
  let curr = target;
  while (curr != null) {
    path.unshift(curr);
    curr = prev.get(curr);
  }
  return path;
}

function safetyScoreFromCost(totalCost, distance) {
  if (totalCost <= 0) return 100;
  const penaltyShare = Math.max(0, totalCost - distance);
  const score = Math.round(100 - Math.min(100, (penaltyShare / Math.max(1, distance + penaltyShare)) * 100));
  return Math.max(0, Math.min(100, score));
}

function riskLabelFromScore(safetyScore) {
  if (safetyScore >= 80) return 'bajo';
  if (safetyScore >= 60) return 'medio';
  if (safetyScore >= 40) return 'alto';
  return 'critico';
}

/**
 * Calcula la mejor ruta entre dos nodos.
 *
 * @param {object} options
 * @param {number} options.organizationId
 * @param {number} options.originNodeId
 * @param {number} options.destinationNodeId
 * @param {string} options.preference   'safest' | 'shortest' | 'balanced'
 * @param {boolean} options.avoidUnmonitored
 * @param {boolean} options.onlyActivePoles
 */
export async function calculateSafeRoute(options) {
  const {
    organizationId,
    originNodeId,
    destinationNodeId,
    preference = 'balanced',
    avoidUnmonitored = false,
    onlyActivePoles = false
  } = options;

  const client = await pool.connect();
  try {
    const { nodes, edges, alertsByZone, diagnosticPenaltyByZone, diagnosticPenaltyByPole } = await fetchGraph(client, organizationId);
    const nodesById = new Map(nodes.map((n) => [n.route_node_id, n]));

    if (!nodesById.has(originNodeId)) {
      const err = new Error('Nodo de origen no existe.');
      err.statusCode = 404;
      throw err;
    }
    if (!nodesById.has(destinationNodeId)) {
      const err = new Error('Nodo de destino no existe.');
      err.statusCode = 404;
      throw err;
    }

    const adj = new Map();
    for (const e of edges) {
      if (!adj.has(e.origin_node_id)) adj.set(e.origin_node_id, []);
      adj.get(e.origin_node_id).push(e);
    }

    // Pesos según preferencia
    const distanceWeight = preference === 'shortest' ? 1.0 : preference === 'safest' ? 0.3 : 0.6;
    const penaltyWeight = preference === 'shortest' ? 0.1 : preference === 'safest' ? 1.0 : 0.7;

    const dist = new Map();
    const cost = new Map(); // distancia "real" en metros acumulada
    const time = new Map();
    const prev = new Map();
    const queue = []; // min-heap simple

    for (const n of nodes) {
      dist.set(n.route_node_id, Infinity);
      cost.set(n.route_node_id, 0);
      time.set(n.route_node_id, 0);
      prev.set(n.route_node_id, null);
    }
    dist.set(originNodeId, 0);
    queue.push({ id: originNodeId, d: 0 });

    while (queue.length) {
      queue.sort((a, b) => a.d - b.d);
      const { id: u, d } = queue.shift();
      if (d > dist.get(u)) continue;
      if (u === destinationNodeId) break;

      const neighbors = adj.get(u) || [];
      for (const edge of neighbors) {
        const v = edge.destination_node_id;
        const vNode = nodesById.get(v);
        if (!vNode) continue;

        if (onlyActivePoles && vNode.pole_id && vNode.pole_status_code !== 'active') continue;
        if (avoidUnmonitored && (!vNode.is_monitored || !edge.is_monitored)) continue;

        const { penalty } = computeNodePenalty(vNode, alertsByZone, diagnosticPenaltyByZone, diagnosticPenaltyByPole);
        const edgeWeight = distanceWeight * Number(edge.distance_m)
                         + penaltyWeight * (Number(edge.base_risk_score || 0) + penalty);

        const alt = d + edgeWeight;
        if (alt < dist.get(v)) {
          dist.set(v, alt);
          cost.set(v, cost.get(u) + Number(edge.distance_m));
          time.set(v, time.get(u) + Number(edge.average_time_sec || 0));
          prev.set(v, u);
          queue.push({ id: v, d: alt });
        }
      }
    }

    if (dist.get(destinationNodeId) === Infinity) {
      // Fallback: intentar sin restricciones duras (si las había)
      if (avoidUnmonitored || onlyActivePoles) {
        return calculateSafeRoute({
          ...options,
          avoidUnmonitored: false,
          onlyActivePoles: false,
          fallbackUsed: true
        });
      }
      const err = new Error('No existe una ruta entre los nodos indicados.');
      err.statusCode = 404;
      throw err;
    }

    const nodePath = reconstructPath(prev, destinationNodeId);
    const totalDistance = cost.get(destinationNodeId);
    const totalTime = time.get(destinationNodeId);
    const totalCost = dist.get(destinationNodeId);
    const safetyScore = safetyScoreFromCost(totalCost, totalDistance);

    // Postes y zonas atravesados
    const polesInPath = [];
    const zonesInPath = new Set();
    const warnings = [];
    const avoidedZones = [];

    for (const id of nodePath) {
      const node = nodesById.get(id);
      if (node?.pole_id) {
        polesInPath.push({
          pole_id: node.pole_id,
          pole_code: node.pole_code,
          public_label: node.public_label,
          status_code: node.pole_status_code,
          is_smart: !!node.has_camera,
          is_gateway: !!node.is_gateway,
          light_intensity_percent: node.light_intensity_percent ?? null,
          zone_name: node.zone_name
        });
      }
      if (node?.zone_id) zonesInPath.add(node.zone_id);

      const { reasons } = computeNodePenalty(node, alertsByZone, diagnosticPenaltyByZone, diagnosticPenaltyByPole);
      if (reasons.length) {
        warnings.push({ node_id: id, node_name: node.node_name, reasons });
      }
    }

    // Zonas evitadas: las zonas no monitoreadas que existían pero no están en la ruta
    for (const n of nodes) {
      if (n.zone_id && !zonesInPath.has(n.zone_id) && !n.is_monitored) {
        if (!avoidedZones.some((z) => z.zone_id === n.zone_id)) {
          avoidedZones.push({ zone_id: n.zone_id, zone_name: n.zone_name || 'Zona sin nombre' });
        }
      }
    }

    const riskLabel = riskLabelFromScore(safetyScore);
    const fullyMonitored = nodePath.every((id) => nodesById.get(id)?.is_monitored);

    let recommendationReason;
    if (fullyMonitored && safetyScore >= 80) {
      recommendationReason = 'Ruta con cobertura completa de postes activos y zonas iluminadas.';
    } else if (fullyMonitored) {
      recommendationReason = 'Ruta dentro del área monitoreada con algunos puntos de menor iluminación.';
    } else {
      recommendationReason = 'No se encontró una ruta completamente monitoreada. Se muestra la alternativa menos riesgosa disponible.';
    }

    return {
      origin_node_id: originNodeId,
      destination_node_id: destinationNodeId,
      preference,
      path: nodePath,
      path_nodes: nodePath.map((id) => {
        const n = nodesById.get(id);
        return {
          route_node_id: n.route_node_id,
          node_code: n.node_code,
          node_name: n.node_name,
          latitude: Number(n.latitude),
          longitude: Number(n.longitude),
          is_monitored: n.is_monitored,
          pole_id: n.pole_id,
          pole_code: n.pole_code,
          pole_status_code: n.pole_status_code,
          zone_id: n.zone_id,
          zone_name: n.zone_name
        };
      }),
      total_distance_m: totalDistance,
      total_time_sec: totalTime,
      safety_score: safetyScore,
      risk_label: riskLabel,
      fully_monitored: fullyMonitored,
      poles_in_path: polesInPath,
      smart_poles_count: polesInPath.filter((p) => p.is_smart).length,
      active_poles_count: polesInPath.filter((p) => p.status_code === 'active').length,
      avoided_zones: avoidedZones,
      warnings,
      recommendation_reason: recommendationReason,
      fallback_used: !!options.fallbackUsed
    };
  } finally {
    client.release();
  }
}

export const dijkstraConstants = { PENALTY };
