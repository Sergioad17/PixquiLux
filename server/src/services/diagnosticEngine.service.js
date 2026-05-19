import { pool, withTransaction } from '../db/pool.js';
import { buildDiagnosticsFromData } from './diagnosticRules.service.js';
import { evaluateRisk } from './predictiveRisk.service.js';
import { buildMapImpact, buildRouteImpact } from './diagnosticImpact.service.js';
import { logDiagnosticAction, listDiagnosticAudit } from '../utils/diagnosticAudit.js';

function toPriority(riskLevel) {
  if (riskLevel === 'critico') return 1;
  if (riskLevel === 'alto') return 2;
  if (riskLevel === 'medio') return 3;
  return 4;
}

function actionForType(type) {
  if (type === 'poste_apagado') return 'Programar mantenimiento correctivo e inspección presencial.';
  if (type === 'camara_obstruida') return 'Solicitar limpieza de cámara y validar cobertura de monitoreo.';
  if (type === 'consumo_anormal') return 'Revisar alimentación eléctrica y ajustar perfil de intensidad.';
  if (type === 'zona_no_monitoreada') return 'Evaluar instalación de poste inteligente para ampliar cobertura.';
  if (type === 'boton_ayuda') return 'Priorizar atención crítica y activar protocolo de revisión humana.';
  return 'Revisar telemetría y ejecutar acción preventiva según bitácora.';
}

async function collectData(client, organizationId) {
  const [polesRes, zonesRes, alertsRes, maintenanceRes, recentRes] = await Promise.all([
    client.query(`SELECT p.pole_id, p.pole_code, p.zone_id, ps.status_code,
                        pm.has_camera, pcs.light_intensity_percent, pcs.communication_online,
                        pcs.power_watts, pcs.motion_detected
                   FROM poles p
                   JOIN pole_statuses ps ON ps.pole_status_id = p.pole_status_id
                   JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
              LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
                  WHERE p.organization_id = $1 AND p.deleted_at IS NULL`, [organizationId]),
    client.query(`SELECT zone_id, zone_name, is_monitored FROM zones WHERE organization_id = $1`, [organizationId]),
    client.query(`SELECT e.event_id, e.pole_id, e.zone_id, e.route_session_id, et.event_code, es.severity_code
                    FROM system_events e
                    JOIN event_types et ON et.event_type_id = e.event_type_id
                    JOIN event_severities es ON es.severity_id = e.severity_id
                    JOIN event_statuses st ON st.event_status_id = e.event_status_id
                   WHERE e.organization_id = $1
                     AND st.status_code IN ('open','acknowledged','in_review')
                     AND e.occurred_at >= now() - interval '24 hours'`, [organizationId]),
    client.query(`SELECT pole_id, COUNT(*)::int AS pending_count
                    FROM maintenance_reports mr
                    JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
                   WHERE mr.organization_id = $1 AND ms.status_code IN ('pending','assigned','in_progress')
                   GROUP BY pole_id`, [organizationId]),
    client.query(`SELECT diagnostic_type, pole_id, zone_id
                    FROM intelligent_diagnostics
                   WHERE organization_id = $1 AND created_at >= now() - interval '24 hours'`, [organizationId])
  ]);

  const zonesById = new Map(zonesRes.rows.map((z) => [z.zone_id, z]));
  const alertsByPole = new Map();
  const alertsByZone = new Map();
  for (const a of alertsRes.rows) {
    if (a.pole_id) {
      if (!alertsByPole.has(a.pole_id)) alertsByPole.set(a.pole_id, []);
      alertsByPole.get(a.pole_id).push(a);
    }
    if (a.zone_id) {
      if (!alertsByZone.has(a.zone_id)) alertsByZone.set(a.zone_id, []);
      alertsByZone.get(a.zone_id).push(a);
    }
  }

  const pendingMaintenanceByPole = new Map(maintenanceRes.rows.map((r) => [r.pole_id, Number(r.pending_count)]));
  const recentDiagnosticsByTarget = new Set(recentRes.rows.map((r) => `${r.diagnostic_type}:${r.pole_id || 'na'}:${r.zone_id || 'na'}`));

  return {
    poles: polesRes.rows,
    zonesById,
    alertsByPole,
    alertsByZone,
    pendingMaintenanceByPole,
    recentDiagnosticsByTarget
  };
}

export async function runDiagnostics({ organizationId, modelMode = 'rules_based' }) {
  return withTransaction(async (client) => {
    const data = await collectData(client, organizationId);
    const candidates = buildDiagnosticsFromData(data);
    const created = [];

    for (const item of candidates) {
      const prediction = await evaluateRisk({ ...item.context, recommendedAction: actionForType(item.diagnostic_type) }, { modelMode });

      const insert = await client.query(
        `INSERT INTO intelligent_diagnostics (
          organization_id, diagnostic_type, title, description,
          risk_score, risk_level, priority, status,
          pole_id, zone_id, related_event_id, related_route_session_id,
          recommended_action, module_impact, route_penalty,
          maintenance_priority, energy_recommendation,
          model_mode, confidence_percent, metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,'nuevo',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb)
        RETURNING *`,
        [
          organizationId,
          item.diagnostic_type,
          item.title,
          item.description,
          prediction.risk_score,
          prediction.risk_level,
          toPriority(prediction.risk_level),
          item.context.pole?.pole_id || null,
          item.context.zone?.zone_id || null,
          item.context.event?.event_id || null,
          item.context.event?.route_session_id || null,
          prediction.recommended_action,
          item.context.affectsSafeRoute ? 'trayecto_seguro,mapa,alertas' : 'mapa,postes,mantenimiento',
          prediction.route_penalty,
          prediction.maintenance_priority,
          prediction.energy_recommendation,
          prediction.model_mode,
          prediction.confidence_percent,
          JSON.stringify({ explanation: prediction.explanation })
        ]
      );

      const diagnostic = insert.rows[0];
      created.push(diagnostic);

      await client.query(
        `INSERT INTO prediction_logs (
          organization_id, model_mode, input_context, output_prediction, risk_score, risk_level
        ) VALUES ($1,$2,$3::jsonb,$4::jsonb,$5,$6)`,
        [organizationId, prediction.model_mode, JSON.stringify(item.context), JSON.stringify(prediction), prediction.risk_score, prediction.risk_level]
      );

      await logDiagnosticAction(client, {
        diagnosticId: diagnostic.diagnostic_id,
        action: 'created',
        newData: { risk_level: diagnostic.risk_level, priority: diagnostic.priority },
        description: 'Diagnóstico generado por motor transversal'
      });
    }

    return {
      created_count: created.length,
      created
    };
  });
}

export async function listDiagnostics(filters = {}) {
  const params = [];
  const where = [];
  if (filters.organization_id) { params.push(Number(filters.organization_id)); where.push(`organization_id = $${params.length}`); }
  if (filters.status) { params.push(filters.status); where.push(`status = $${params.length}`); }
  if (filters.risk_level) { params.push(filters.risk_level); where.push(`risk_level = $${params.length}`); }

  const { rows } = await pool.query(
    `SELECT *
       FROM intelligent_diagnostics
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY created_at DESC
      LIMIT 500`,
    params
  );
  return rows;
}

export async function getDiagnosticsSummary(organizationId) {
  const [base, topZones, topPoles, energy] = await Promise.all([
    pool.query(`SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status IN ('nuevo','en_atencion'))::int AS active,
      COUNT(*) FILTER (WHERE risk_level = 'critico' AND status IN ('nuevo','en_atencion'))::int AS critical,
      COUNT(*) FILTER (WHERE risk_level = 'alto' AND status IN ('nuevo','en_atencion'))::int AS high
      FROM intelligent_diagnostics
      WHERE organization_id = $1`, [organizationId]),
    pool.query(`SELECT zone_id, MAX(risk_score)::int AS max_risk, COUNT(*)::int AS total
                FROM intelligent_diagnostics
                WHERE organization_id = $1 AND zone_id IS NOT NULL AND status IN ('nuevo','en_atencion')
                GROUP BY zone_id ORDER BY max_risk DESC, total DESC LIMIT 5`, [organizationId]),
    pool.query(`SELECT pole_id, MAX(risk_score)::int AS max_risk, COUNT(*)::int AS total
                FROM intelligent_diagnostics
                WHERE organization_id = $1 AND pole_id IS NOT NULL AND status IN ('nuevo','en_atencion')
                GROUP BY pole_id ORDER BY max_risk DESC, total DESC LIMIT 5`, [organizationId]),
    pool.query(`SELECT diagnostic_id, energy_recommendation
                FROM intelligent_diagnostics
                WHERE organization_id = $1
                  AND energy_recommendation IS NOT NULL
                  AND status IN ('nuevo','en_atencion')
                ORDER BY risk_score DESC, created_at DESC LIMIT 5`, [organizationId])
  ]);

  return {
    ...(base.rows[0] || {}),
    top_zones: topZones.rows,
    top_poles: topPoles.rows,
    energy_recommendations: energy.rows
  };
}

export async function getDiagnosticsByPole(poleId) {
  const { rows } = await pool.query(`SELECT * FROM intelligent_diagnostics WHERE pole_id = $1 ORDER BY created_at DESC`, [poleId]);
  return rows;
}

export async function getDiagnosticsByZone(zoneId) {
  const { rows } = await pool.query(`SELECT * FROM intelligent_diagnostics WHERE zone_id = $1 ORDER BY created_at DESC`, [zoneId]);
  return rows;
}

export async function getDiagnosticsByEvent(eventId) {
  const { rows } = await pool.query(`SELECT * FROM intelligent_diagnostics WHERE related_event_id = $1 ORDER BY created_at DESC`, [eventId]);
  return rows;
}

export async function getRouteImpact(organizationId) {
  const { rows } = await pool.query(
    `SELECT * FROM intelligent_diagnostics
      WHERE organization_id = $1 AND status IN ('nuevo','en_atencion')
        AND route_penalty > 0
      ORDER BY risk_score DESC, created_at DESC`,
    [organizationId]
  );
  return buildRouteImpact(rows);
}

export async function getMapImpact(organizationId) {
  const { rows } = await pool.query(
    `SELECT * FROM intelligent_diagnostics
      WHERE organization_id = $1 AND status IN ('nuevo','en_atencion')
      ORDER BY risk_score DESC, created_at DESC`,
    [organizationId]
  );
  return buildMapImpact(rows);
}

export async function updateDiagnosticStatus(diagnosticId, payload, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const prev = await client.query(`SELECT * FROM intelligent_diagnostics WHERE diagnostic_id = $1`, [diagnosticId]);
    if (!prev.rowCount) {
      const err = new Error('Diagnóstico no encontrado.');
      err.statusCode = 404;
      throw err;
    }

    const status = payload.status;
    const reviewedAt = ['en_revision', 'en_atencion', 'descartado', 'resuelto'].includes(status) ? 'now()' : 'reviewed_at';
    const resolvedAt = status === 'resuelto' ? 'now()' : 'resolved_at';

    const update = await client.query(
      `UPDATE intelligent_diagnostics
          SET status = $2,
              reviewed_at = ${reviewedAt},
              resolved_at = ${resolvedAt}
        WHERE diagnostic_id = $1
      RETURNING *`,
      [diagnosticId, status]
    );

    await logDiagnosticAction(client, {
      diagnosticId,
      userId,
      action: `status_${status}`,
      previousData: { status: prev.rows[0].status },
      newData: { status },
      description: payload.note || `Cambio de estado a ${status}`
    });

    return update.rows[0];
  });
}

export async function applyDiagnosticRecommendation(diagnosticId, payload = {}, { userId = null } = {}) {
  return withTransaction(async (client) => {
    const rowRes = await client.query(`SELECT * FROM intelligent_diagnostics WHERE diagnostic_id = $1`, [diagnosticId]);
    if (!rowRes.rowCount) {
      const err = new Error('Diagnóstico no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const d = rowRes.rows[0];

    let maintenanceReportId = d.related_maintenance_report_id;
    if (payload.create_maintenance && d.pole_id) {
      const typeRes = await client.query(`SELECT maintenance_report_type_id FROM maintenance_report_types WHERE type_code = 'other' LIMIT 1`);
      const statusRes = await client.query(`SELECT maintenance_status_id FROM maintenance_statuses WHERE status_code = 'pending' LIMIT 1`);
      if (typeRes.rowCount && statusRes.rowCount) {
        const ins = await client.query(
          `INSERT INTO maintenance_reports (
            organization_id, maintenance_report_type_id, pole_id, zone_id,
            title, description, priority, maintenance_status_id
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          RETURNING maintenance_report_id`,
          [
            d.organization_id,
            typeRes.rows[0].maintenance_report_type_id,
            d.pole_id,
            d.zone_id,
            `Mantenimiento desde diagnostico #${d.diagnostic_id}`,
            d.recommended_action,
            d.maintenance_priority,
            statusRes.rows[0].maintenance_status_id
          ]
        );
        maintenanceReportId = ins.rows[0].maintenance_report_id;
      }
    }

    const updated = await client.query(
      `UPDATE intelligent_diagnostics
          SET status = 'en_atencion',
              related_maintenance_report_id = COALESCE($2, related_maintenance_report_id),
              reviewed_at = now()
        WHERE diagnostic_id = $1
      RETURNING *`,
      [diagnosticId, maintenanceReportId || null]
    );

    await logDiagnosticAction(client, {
      diagnosticId,
      userId,
      action: 'recommendation_applied',
      previousData: { status: d.status },
      newData: { status: 'en_atencion', maintenance_report_id: maintenanceReportId || null },
      description: payload.note || 'Aplicación de recomendación del diagnóstico'
    });

    return updated.rows[0];
  });
}

export async function getDiagnosticAuditTrail(diagnosticId, options = {}) {
  const client = await pool.connect();
  try {
    return await listDiagnosticAudit(client, diagnosticId, options);
  } finally {
    client.release();
  }
}
