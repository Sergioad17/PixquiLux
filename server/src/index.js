import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import polesRoutes from './routes/poles.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import safeRoutesRoutes from './routes/safeRoutes.routes.js';
import diagnosticsRoutes from './routes/diagnostics.routes.js';
import logsRoutes from './routes/logs.routes.js';
import maintenanceRoutes from './routes/maintenance.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import { evaluateRisk, trainPredictiveModel, getPredictiveModelStatus } from './services/predictiveRisk.service.js';
import { pool } from './db/pool.js';
import { ensureDiagnosticsTables, ensureSystemAuditLogsTable, ensureMaintenanceTables, ensureSettingsTables } from './db/bootstrap.js';

dotenv.config();

const app = express();
app.set('trust proxy', true);
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

function computePoleStateFromEvent(eventType) {
  const t = eventType.toLowerCase();
  if (t.includes('sin comunicación')) return { status: 'offline', intensity: 0 };
  if (t.includes('apagado')) return { status: 'failure', intensity: 0 };
  if (t.includes('baja iluminación')) return { status: 'low_light', intensity: 40 };
  if (t.includes('botón de ayuda') || t.includes('movimiento brusco') || t.includes('objeto peligroso')) {
    return { status: 'alert', intensity: 100 };
  }
  if (t.includes('movimiento detectado')) return { status: 'active', intensity: 70 };
  if (t.includes('cámara obstruida')) return { status: 'alert', intensity: 100 };
  return null;
}

async function getCommonData(client) {
  const [polesRes, zonesRes, alertsRes, diagnosticsRes, routesRes, logsRes, maintenanceRes, energyRes] = await Promise.all([
    client.query(`SELECT p.id, p.label, p.type, p.zone_id AS "zoneId", z.name AS "zoneName", p.status,
      p.light_intensity AS "lightIntensity", p.risk_level AS "riskLevel", p.latitude, p.longitude, p.x, p.y,
      p.last_connection AS "lastConnection", p.last_event AS "lastEvent", p.is_gateway AS "isGateway",
      p.is_simulated AS "isSimulated", p.communication, p.devices
      FROM pix_poles p JOIN pix_zones z ON z.id = p.zone_id ORDER BY p.id`),
    client.query(`SELECT id, name, monitored, x, y, width, height, risk, heat_level AS "heatLevel" FROM pix_zones ORDER BY id`),
    client.query(`SELECT alert_code AS id, type, zone, pole_id AS "poleId", risk, time_text AS time, status FROM pix_alerts ORDER BY created_at DESC`),
    client.query(`SELECT diag_code AS id, priority, message, reason, action, target FROM pix_diagnostics ORDER BY created_at DESC`),
    client.query(`SELECT active, completed_today AS "completedToday", confirmed_arrivals AS "confirmedArrivals", warning_routes AS "warningRoutes", avoided_zones AS "avoidedZones", recommendation FROM pix_routes ORDER BY id DESC LIMIT 1`),
    client.query(`SELECT log_code AS id, time_text AS time, event, description, target FROM pix_logs ORDER BY created_at DESC LIMIT 20`),
    client.query(`SELECT mt_code AS id, pole_id AS "poleId", zone, fault, priority, status, report_date AS date FROM pix_maintenance ORDER BY created_at DESC LIMIT 20`),
    client.query(`SELECT saving_percent AS "savingPercent", saving_mode_poles AS "savingModePoles", boosted_poles AS "boostedPoles", emergency_poles AS "emergencyPoles", daily_consumption_kwh AS "dailyConsumptionKwh" FROM pix_energy ORDER BY id DESC LIMIT 1`)
  ]);

  return {
    poles: polesRes.rows,
    zones: zonesRes.rows,
    alerts: alertsRes.rows,
    diagnostics: diagnosticsRes.rows,
    routes: routesRes.rows[0] || {
      active: 0,
      completedToday: 0,
      confirmedArrivals: 0,
      warningRoutes: 0,
      avoidedZones: [],
      recommendation: { path: [], distance: '', eta: '', safetyLevel: '', reason: '' }
    },
    logs: logsRes.rows,
    maintenance: maintenanceRes.rows,
    energy: energyRes.rows[0] || { savingPercent: 0, savingModePoles: 0, boostedPoles: 0, emergencyPoles: 0, dailyConsumptionKwh: 0 }
  };
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('/api/inicio', async (_req, res) => {
  const client = await pool.connect();
  try {
    const data = await getCommonData(client);
    res.json({
      poles: data.poles,
      zones: data.zones,
      alerts: data.alerts,
      diagnostics: data.diagnostics,
      routes: data.routes
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.get('/api/mapa', async (_req, res) => {
  const client = await pool.connect();
  try {
    const data = await getCommonData(client);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Módulo Postes (esquema normalizado alumbrado.*)
app.use('/api/poles', polesRoutes);
// Módulo Alertas
app.use('/api/alerts', alertsRoutes);
// Módulo Trayecto Seguro
app.use('/api/safe-routes', safeRoutesRoutes);
// Alias para grafo de nodos/edges según contrato
app.use('/api/routes', safeRoutesRoutes);
app.use('/api/diagnostics', diagnosticsRoutes);
// Módulo Bitácora (historial global y trazabilidad del sistema)
app.use('/api/logs', logsRoutes);
// Módulo Mantenimiento (reportes, órdenes de trabajo y trazabilidad)
app.use('/api/maintenance', maintenanceRoutes);
// Módulo Configuración (parámetros generales, usuarios, roles, catálogos)
app.use('/api/settings', settingsRoutes);

app.post('/api/predictive-risk/evaluate', async (req, res) => {
  try {
    const context = req.body?.context || req.body || {};
    const modelMode = req.body?.model_mode || 'rules_based';
    const prediction = await evaluateRisk(context, { modelMode });
    res.json({ ok: true, prediction });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/predictive-risk/train', async (req, res) => {
  try {
    const samples = req.body?.samples || [];
    const training = await trainPredictiveModel(samples);
    res.json({ ok: true, training });
  } catch (error) {
    res.status(error?.statusCode || 500).json({ ok: false, error: error.message });
  }
});

app.get('/api/predictive-risk/model-status', async (_req, res) => {
  try {
    const status = await getPredictiveModelStatus();
    res.json({ ok: true, status });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/mapa/simulate-event', async (req, res) => {
  const client = await pool.connect();
  try {
    const { poleId, type, risk, description } = req.body;
    await client.query('BEGIN');

    const eventState = computePoleStateFromEvent(type);
    if (eventState) {
      await client.query(
        `UPDATE pix_poles SET status = $1, light_intensity = $2, risk_level = LOWER($3), last_event = COALESCE(NULLIF($4, ''), $5), last_connection = 'Hace 0 min', updated_at = NOW() WHERE id = $6`,
        [eventState.status, eventState.intensity, risk, description || '', type, poleId]
      );
    }

    const poleRow = await client.query(`SELECT z.name AS zone FROM pix_poles p JOIN pix_zones z ON z.id = p.zone_id WHERE p.id = $1`, [poleId]);
    const zone = poleRow.rows[0]?.zone || 'N/A';

    const alertInsert = await client.query(
      `INSERT INTO pix_alerts (alert_code, type, zone, pole_id, risk, time_text, status)
       VALUES (CONCAT('AL-', LPAD((NEXTVAL('pix_alert_seq'))::text, 3, '0')), $1, $2, $3, $4,
       TO_CHAR(NOW(), 'HH24:MI'), 'Abierta') RETURNING alert_code AS id`,
      [type, zone, poleId, risk]
    );

    await client.query(
      `INSERT INTO pix_logs (log_code, time_text, event, description, target)
       VALUES (CONCAT('LG-', LPAD((NEXTVAL('pix_log_seq'))::text, 3, '0')), TO_CHAR(NOW(), 'HH24:MI'), 'Alerta generada', $1, $2)`,
      [`${type} en ${poleId}.`, zone]
    );

    await client.query('COMMIT');
    res.json({ ok: true, alertId: alertInsert.rows[0].id });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.post('/api/mapa/maintenance-report', async (req, res) => {
  const client = await pool.connect();
  try {
    const { poleId, zone, fault, priority, status, description } = req.body;
    await client.query('BEGIN');

    const mt = await client.query(
      `INSERT INTO pix_maintenance (mt_code, pole_id, zone, fault, priority, status, report_date)
       VALUES (CONCAT('MT-', LPAD((NEXTVAL('pix_maintenance_seq'))::text, 3, '0')), $1, $2, $3, $4, $5, CURRENT_DATE)
       RETURNING mt_code AS id`,
      [poleId, zone, fault, priority, status]
    );

    await client.query(
      `INSERT INTO pix_logs (log_code, time_text, event, description, target)
       VALUES (CONCAT('LG-', LPAD((NEXTVAL('pix_log_seq'))::text, 3, '0')), TO_CHAR(NOW(), 'HH24:MI'), 'Mantenimiento reportado', $1, $2)`,
      [`${fault} en ${poleId}. ${description || ''}`.trim(), zone]
    );

    await client.query('COMMIT');
    res.json({ ok: true, maintenanceId: mt.rows[0].id });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.patch('/api/mapa/alerts/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !String(status).trim()) {
      return res.status(400).json({ ok: false, error: 'status es obligatorio' });
    }

    const updateAlert = await pool.query(
      `UPDATE pix_alerts SET status = $1 WHERE alert_code = $2 RETURNING pole_id, status`,
      [status, req.params.id]
    );
    if (!updateAlert.rowCount) {
      return res.status(404).json({ ok: false, error: 'Alerta no encontrada' });
    }

    const updated = updateAlert.rows[0];
    if (updated.pole_id && String(updated.status).toLowerCase() === 'resuelta') {
      await pool.query(
        `UPDATE pix_poles
            SET status = 'active',
                light_intensity = CASE WHEN light_intensity <= 0 THEN 70 ELSE light_intensity END,
                risk_level = 'bajo',
                updated_at = NOW()
          WHERE id = $1`,
        [updated.pole_id]
      );
    }

    res.json({ ok: true, alertId: req.params.id, status: updated.status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/mapa/calculate-route', async (req, res) => {
  try {
    const { origin, destination } = req.body;
    const blocked = await pool.query(`SELECT DISTINCT zone FROM pix_alerts WHERE status IN ('Abierta', 'En revisión')`);
    const blockedZones = blocked.rows.map((row) => row.zone);

    const path = [origin, 'Biblioteca', 'Parque', destination].filter((value, index, arr) => arr.indexOf(value) === index);
    const hasBlocked = path.some((zone) => blockedZones.includes(zone));

    const recommendation = {
      path,
      distance: hasBlocked ? '1.5 km' : '1.2 km',
      eta: hasBlocked ? '18 min' : '14 min',
      safetyLevel: hasBlocked ? 'Ruta con advertencia' : 'Ruta recomendada',
      reason: hasBlocked
        ? 'Se aplicó penalización por alerta activa y zonas de riesgo.'
        : 'Se priorizaron postes activos e iluminados.'
    };

    await pool.query(
      `INSERT INTO pix_routes (active, completed_today, confirmed_arrivals, warning_routes, avoided_zones, recommendation)
       VALUES (3, 14, 13, $1, $2, $3)`,
      [hasBlocked ? 2 : 1, blockedZones, recommendation]
    );

    res.json({ recommendation });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const port = Number(process.env.PORT || 4000);
async function startServer() {
  try {
    await ensureDiagnosticsTables(pool);
    await ensureSystemAuditLogsTable(pool);
    await ensureMaintenanceTables(pool);
    await ensureSettingsTables(pool);
    app.listen(port, () => {
      console.log(`PixquiLux backend running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Failed to initialize database schema:', error);
    process.exit(1);
  }
}

startServer();
