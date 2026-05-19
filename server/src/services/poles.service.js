import { pool, withTransaction } from '../db/pool.js';
import { logPoleAction, listPoleAudit } from '../utils/audit.js';
import { createSystemEvent, listPoleEvents } from '../utils/events.js';
import { issueLightingCommand } from '../utils/lighting.js';

/* =========================================================
 * Helpers
 * ========================================================= */

const DEFAULT_BASIC_DEVICES = [
  'led_lamp', 'ldr', 'pir', 'current_sensor', 'help_button', 'zigbee_radio'
];

const DEFAULT_SMART_DEVICES = [
  'led_lamp', 'ldr', 'pir', 'current_sensor', 'help_button',
  'ptz_camera', 'thermal_camera', 'microphone', 'speaker',
  'zigbee_radio', 'cellular_modem', 'edge_ai'
];

async function getCatalog(client, table, codeColumn, keyColumn, code) {
  const { rows } = await client.query(
    `SELECT ${keyColumn} AS id FROM ${table} WHERE ${codeColumn} = $1`,
    [code]
  );
  return rows[0]?.id ?? null;
}

async function getPoleModel(client, poleModelId) {
  const { rows } = await client.query(
    `SELECT pole_model_id, model_code, model_name, height_m, has_camera,
            has_microphone, has_speaker, has_help_button, has_thermal_vision,
            has_night_vision, has_edge_ai, is_gateway
       FROM pole_models
      WHERE pole_model_id = $1`,
    [poleModelId]
  );
  return rows[0] || null;
}

function buildPoleSummaryQuery(filters = {}) {
  const params = [];
  const where = [];

  if (!filters.include_disabled) {
    where.push('p.deleted_at IS NULL');
  }
  if (filters.organization_id) {
    params.push(filters.organization_id);
    where.push(`p.organization_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`ps.status_code = $${params.length}`);
  }
  if (filters.zone_id) {
    params.push(filters.zone_id);
    where.push(`p.zone_id = $${params.length}`);
  }
  if (filters.type) {
    // 'basic' | 'smart'
    if (filters.type === 'basic') {
      where.push('pm.has_camera = false');
    } else if (filters.type === 'smart') {
      where.push('pm.has_camera = true');
    }
  }
  if (filters.risk) {
    // bajo<=20, medio<=50, alto<=80, critico>80
    const risk = String(filters.risk).toLowerCase();
    if (risk === 'bajo')      where.push('COALESCE(pcs.risk_score,0) <= 20');
    else if (risk === 'medio') where.push('COALESCE(pcs.risk_score,0) BETWEEN 21 AND 50');
    else if (risk === 'alto')  where.push('COALESCE(pcs.risk_score,0) BETWEEN 51 AND 80');
    else if (risk === 'critico') where.push('COALESCE(pcs.risk_score,0) > 80');
  }
  if (filters.search) {
    params.push(`%${filters.search.toLowerCase()}%`);
    const idx = `$${params.length}`;
    where.push(`(
      LOWER(p.pole_code) LIKE ${idx}
      OR LOWER(COALESCE(p.public_label,'')) LIKE ${idx}
      OR LOWER(COALESCE(z.zone_name,'')) LIKE ${idx}
    )`);
  }

  const sql = `
    SELECT
      p.pole_id, p.pole_code, p.public_label,
      p.organization_id, p.zone_id, p.gateway_pole_id,
      p.latitude, p.longitude, p.coverage_radius_m,
      p.installation_date, p.is_simulated, p.mesh_address,
      p.deleted_at,
      pm.pole_model_id, pm.model_code, pm.model_name,
      pm.has_camera, pm.has_microphone, pm.has_speaker,
      pm.has_help_button, pm.has_thermal_vision, pm.has_night_vision,
      pm.has_edge_ai, pm.is_gateway,
      ps.pole_status_id, ps.status_code, ps.status_name,
      z.zone_name,
      pcs.light_intensity_percent, pcs.is_night_mode, pcs.motion_detected,
      pcs.power_watts, pcs.thermal_active, pcs.night_vision_active,
      pcs.communication_online, pcs.risk_score, pcs.last_telemetry_at,
      pcs.updated_at AS state_updated_at
    FROM poles p
    JOIN pole_models pm    ON pm.pole_model_id = p.pole_model_id
    JOIN pole_statuses ps  ON ps.pole_status_id = p.pole_status_id
    LEFT JOIN zones z      ON z.zone_id = p.zone_id
    LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY p.pole_code
  `;
  return { sql, params };
}

function formatPoleRow(row) {
  if (!row) return null;
  const isSmart = !!row.has_camera;
  return {
    pole_id: row.pole_id,
    pole_code: row.pole_code,
    public_label: row.public_label,
    organization_id: row.organization_id,
    zone_id: row.zone_id,
    zone_name: row.zone_name,
    pole_model_id: row.pole_model_id,
    model_code: row.model_code,
    model_name: row.model_name,
    pole_type: isSmart ? 'smart' : 'basic',
    status_code: row.status_code,
    status_name: row.status_name,
    pole_status_id: row.pole_status_id,
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    coverage_radius_m: row.coverage_radius_m !== null ? Number(row.coverage_radius_m) : null,
    installation_date: row.installation_date,
    is_simulated: row.is_simulated,
    mesh_address: row.mesh_address,
    gateway_pole_id: row.gateway_pole_id,
    deleted_at: row.deleted_at,
    light_intensity_percent: row.light_intensity_percent ?? 0,
    is_night_mode: !!row.is_night_mode,
    motion_detected: !!row.motion_detected,
    power_watts: row.power_watts !== null ? Number(row.power_watts) : 0,
    thermal_active: !!row.thermal_active,
    night_vision_active: !!row.night_vision_active,
    communication_online: row.communication_online === null ? true : !!row.communication_online,
    risk_score: row.risk_score ?? 0,
    has_camera: !!row.has_camera,
    has_thermal_vision: !!row.has_thermal_vision,
    has_night_vision: !!row.has_night_vision,
    has_help_button: !!row.has_help_button,
    has_microphone: !!row.has_microphone,
    has_speaker: !!row.has_speaker,
    has_edge_ai: !!row.has_edge_ai,
    is_gateway: !!row.is_gateway,
    last_telemetry_at: row.last_telemetry_at,
    state_updated_at: row.state_updated_at
  };
}

function riskLabel(score = 0) {
  if (score <= 20) return 'bajo';
  if (score <= 50) return 'medio';
  if (score <= 80) return 'alto';
  return 'critico';
}

/* =========================================================
 * Listado / Detalle
 * ========================================================= */

export async function listPoles(filters) {
  const { sql, params } = buildPoleSummaryQuery(filters);
  const { rows } = await pool.query(sql, params);
  return rows.map((row) => ({ ...formatPoleRow(row), risk_label: riskLabel(row.risk_score) }));
}

export async function getPoleById(poleId) {
  const client = await pool.connect();
  try {
    // Query exclusivo para detalle: filtra por p.pole_id directamente y trae
    // el mismo conjunto de columnas que el listado para mantener consistencia
    // (formatPoleRow espera estas mismas columnas).
    //
    // OJO: se hace WHERE explícito en lugar de reusar buildPoleSummaryQuery
    // con string-replace, porque ese patrón fallaba cuando no había WHERE en
    // la query original — el AND quedaba pegado al ON del último LEFT JOIN
    // y la consulta devolvía cualquier poste, no el solicitado.
    const detailSql = `
      SELECT
        p.pole_id, p.pole_code, p.public_label,
        p.organization_id, p.zone_id, p.gateway_pole_id,
        p.latitude, p.longitude, p.coverage_radius_m,
        p.installation_date, p.is_simulated, p.mesh_address,
        p.deleted_at,
        pm.pole_model_id, pm.model_code, pm.model_name,
        pm.has_camera, pm.has_microphone, pm.has_speaker,
        pm.has_help_button, pm.has_thermal_vision, pm.has_night_vision,
        pm.has_edge_ai, pm.is_gateway,
        ps.pole_status_id, ps.status_code, ps.status_name,
        z.zone_name,
        pcs.light_intensity_percent, pcs.is_night_mode, pcs.motion_detected,
        pcs.power_watts, pcs.thermal_active, pcs.night_vision_active,
        pcs.communication_online, pcs.risk_score, pcs.last_telemetry_at,
        pcs.updated_at AS state_updated_at
      FROM poles p
      JOIN pole_models pm    ON pm.pole_model_id = p.pole_model_id
      JOIN pole_statuses ps  ON ps.pole_status_id = p.pole_status_id
      LEFT JOIN zones z      ON z.zone_id = p.zone_id
      LEFT JOIN pole_current_state pcs ON pcs.pole_id = p.pole_id
      WHERE p.pole_id = $1
      LIMIT 1
    `;
    const { rows } = await client.query(detailSql, [poleId]);
    if (!rows.length) return null;
    const pole = { ...formatPoleRow(rows[0]), risk_label: riskLabel(rows[0].risk_score) };

    const [devices, events, maintenance, telemetry, audit, gateway] = await Promise.all([
      listDevices(client, poleId),
      listPoleEvents(client, poleId, { limit: 25 }),
      listMaintenanceReports(client, poleId, { limit: 25 }),
      listTelemetry(client, poleId, { limit: 30 }),
      listPoleAudit(client, poleId, { limit: 25 }),
      pole.gateway_pole_id
        ? client.query(`SELECT pole_id, pole_code, public_label FROM poles WHERE pole_id = $1`, [pole.gateway_pole_id])
        : Promise.resolve({ rows: [] })
    ]);

    return {
      ...pole,
      gateway_pole: gateway.rows[0] || null,
      devices,
      events,
      maintenance,
      telemetry,
      audit
    };
  } finally {
    client.release();
  }
}

async function listDevices(client, poleId) {
  const { rows } = await client.query(
    `SELECT d.device_id, d.device_code, d.serial_number, d.firmware_version,
            d.installed_at, d.last_seen_at, d.is_simulated,
            dt.type_code, dt.type_name, dt.description AS type_description,
            ds.status_code, ds.status_name
       FROM devices d
       JOIN device_types dt ON dt.device_type_id = d.device_type_id
       JOIN device_statuses ds ON ds.device_status_id = d.device_status_id
      WHERE d.pole_id = $1
      ORDER BY dt.type_code`,
    [poleId]
  );
  return rows;
}

async function listMaintenanceReports(client, poleId, { limit = 25 } = {}) {
  const { rows } = await client.query(
    `SELECT mr.maintenance_report_id, mr.title, mr.description, mr.priority,
            mr.reported_at, mr.closed_at,
            mrt.type_code AS report_type_code, mrt.type_name AS report_type_name,
            ms.status_code AS maintenance_status_code, ms.status_name AS maintenance_status_name
       FROM maintenance_reports mr
       JOIN maintenance_report_types mrt ON mrt.maintenance_report_type_id = mr.maintenance_report_type_id
       JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
      WHERE mr.pole_id = $1
      ORDER BY mr.reported_at DESC
      LIMIT $2`,
    [poleId, limit]
  );
  return rows;
}

async function listTelemetry(client, poleId, { limit = 30 } = {}) {
  const { rows } = await client.query(
    `SELECT tr.telemetry_reading_id, tr.value_numeric, tr.quality_percent,
            tr.source, tr.collected_at, tr.received_at,
            mt.metric_code, mt.metric_name, mt.unit
       FROM telemetry_readings tr
       JOIN metric_types mt ON mt.metric_type_id = tr.metric_type_id
      WHERE tr.pole_id = $1
      ORDER BY tr.collected_at DESC
      LIMIT $2`,
    [poleId, limit]
  );
  return rows;
}

/* =========================================================
 * Crear poste
 * ========================================================= */

export async function createPole(payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const model = await getPoleModel(client, payload.pole_model_id);
    if (!model) {
      const err = new Error('pole_model_id no existe.');
      err.statusCode = 400;
      throw err;
    }

    // Unicidad de pole_code por organización
    const dup = await client.query(
      `SELECT pole_id FROM poles WHERE organization_id = $1 AND pole_code = $2`,
      [payload.organization_id, payload.pole_code]
    );
    if (dup.rowCount) {
      const err = new Error('Ya existe un poste con ese pole_code en la organización.');
      err.statusCode = 409;
      throw err;
    }

    // Si es gateway_pole_id, validar
    if (payload.gateway_pole_id) {
      const gw = await client.query(
        `SELECT pole_id FROM poles WHERE pole_id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
        [payload.gateway_pole_id, payload.organization_id]
      );
      if (!gw.rowCount) {
        const err = new Error('gateway_pole_id inválido.');
        err.statusCode = 400;
        throw err;
      }
    }

    const insertPole = await client.query(
      `INSERT INTO poles (
         organization_id, zone_id, pole_model_id, pole_status_id, pole_code,
         public_label, latitude, longitude, installation_date, mesh_address,
         gateway_pole_id, coverage_radius_m, is_simulated
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING pole_id`,
      [
        payload.organization_id,
        payload.zone_id || null,
        payload.pole_model_id,
        payload.pole_status_id,
        payload.pole_code,
        payload.public_label || null,
        payload.latitude,
        payload.longitude,
        payload.installation_date || null,
        payload.mesh_address || null,
        payload.gateway_pole_id || null,
        payload.coverage_radius_m ?? 35,
        payload.is_simulated ?? true
      ]
    );
    const poleId = insertPole.rows[0].pole_id;

    // Estado inicial
    await client.query(
      `INSERT INTO pole_current_state (
         pole_id, light_intensity_percent, is_night_mode, motion_detected,
         power_watts, communication_online, risk_score, last_telemetry_at
       ) VALUES ($1,$2,$3,false,0,$4,0, now())`,
      [
        poleId,
        Number(payload.initial_intensity_percent ?? 0),
        !!payload.is_night_mode,
        payload.communication_online ?? true
      ]
    );

    // Dispositivos por defecto según modelo
    const isSmart = !!model.has_camera;
    const requestedDevices = Array.isArray(payload.devices) && payload.devices.length
      ? payload.devices.map((d) => d.type_code)
      : (isSmart ? DEFAULT_SMART_DEVICES : DEFAULT_BASIC_DEVICES);

    const devStatusId = await getCatalog(client, 'device_statuses', 'status_code', 'device_status_id', 'active');

    for (const typeCode of requestedDevices) {
      const typeId = await getCatalog(client, 'device_types', 'type_code', 'device_type_id', typeCode);
      if (!typeId) continue;
      await client.query(
        `INSERT INTO devices (pole_id, device_type_id, device_status_id, device_code, is_simulated)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (pole_id, device_code) DO NOTHING`,
        [poleId, typeId, devStatusId, `${payload.pole_code}-${typeCode}`, payload.is_simulated ?? true]
      );
    }

    // Evento de bitácora
    const ev = await createSystemEvent(client, {
      organizationId: payload.organization_id,
      eventCode: 'maintenance_required', // reutilizamos como "registro" genérico si no hay un código específico
      severityCode: 'info',
      poleId,
      zoneId: payload.zone_id || null,
      title: `Poste registrado: ${payload.pole_code}`,
      description: `Registro de poste ${isSmart ? 'inteligente' : 'básico'}.`,
      riskScore: 0,
      metadata: { action: 'pole_registered' },
      ipAddress
    });

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: 'pole_registered',
      newData: { pole_code: payload.pole_code, pole_model_id: payload.pole_model_id },
      description: `Poste ${payload.pole_code} registrado.`
    });

    return { pole_id: poleId, event_id: ev.event_id };
  });
}

/* =========================================================
 * Editar poste
 * ========================================================= */

const EDITABLE_FIELDS = [
  'zone_id', 'public_label', 'pole_status_id', 'latitude', 'longitude',
  'installation_date', 'mesh_address', 'gateway_pole_id', 'coverage_radius_m',
  'is_simulated', 'pole_model_id', 'pole_code'
];

export async function updatePole(poleId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const prevRes = await client.query(
      `SELECT * FROM poles WHERE pole_id = $1`,
      [poleId]
    );
    if (!prevRes.rowCount) {
      const err = new Error('Poste no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const previous = prevRes.rows[0];

    const sets = [];
    const params = [];
    const newData = {};

    for (const field of EDITABLE_FIELDS) {
      if (payload[field] !== undefined) {
        params.push(payload[field]);
        sets.push(`${field} = $${params.length}`);
        newData[field] = payload[field];
      }
    }

    if (!sets.length) {
      return { pole_id: poleId, updated: false };
    }

    sets.push('updated_at = now()');
    params.push(poleId);

    await client.query(
      `UPDATE poles SET ${sets.join(', ')} WHERE pole_id = $${params.length}`,
      params
    );

    // Si llegan dispositivos, sincronizar (alta nueva, no borra existentes)
    if (Array.isArray(payload.devices)) {
      const devStatusId = await getCatalog(client, 'device_statuses', 'status_code', 'device_status_id', 'active');
      for (const dev of payload.devices) {
        if (!dev?.type_code) continue;
        const typeId = await getCatalog(client, 'device_types', 'type_code', 'device_type_id', dev.type_code);
        if (!typeId) continue;
        await client.query(
          `INSERT INTO devices (pole_id, device_type_id, device_status_id, device_code, is_simulated)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (pole_id, device_code) DO UPDATE
             SET device_status_id = EXCLUDED.device_status_id,
                 updated_at = now()`,
          [poleId, typeId, devStatusId, dev.device_code || `${previous.pole_code}-${dev.type_code}`, dev.is_simulated ?? true]
        );
      }
    }

    await createSystemEvent(client, {
      organizationId: previous.organization_id,
      eventCode: 'maintenance_required',
      severityCode: 'info',
      poleId,
      zoneId: payload.zone_id ?? previous.zone_id,
      title: `Poste editado: ${previous.pole_code}`,
      description: 'Edición de poste',
      metadata: { action: 'pole_updated', fields: Object.keys(newData) },
      ipAddress
    });

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: 'pole_updated',
      previousData: pickFields(previous, Object.keys(newData)),
      newData,
      description: `Poste ${previous.pole_code} editado.`
    });

    return { pole_id: poleId, updated: true };
  });
}

function pickFields(obj, fields) {
  const out = {};
  for (const f of fields) {
    if (obj[f] !== undefined) out[f] = obj[f];
  }
  return out;
}

/* =========================================================
 * Cambiar estado
 * ========================================================= */

export async function updatePoleStatus(poleId, { status_code, pole_status_id, reason }, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    let statusId = pole_status_id;
    if (!statusId && status_code) {
      statusId = await getCatalog(client, 'pole_statuses', 'status_code', 'pole_status_id', status_code);
    }
    if (!statusId) {
      const err = new Error('Estado de poste inválido.');
      err.statusCode = 400;
      throw err;
    }

    const prevRes = await client.query(
      `SELECT p.pole_id, p.organization_id, p.zone_id, p.pole_code, p.pole_status_id,
              ps.status_code AS previous_code
         FROM poles p
         JOIN pole_statuses ps ON ps.pole_status_id = p.pole_status_id
        WHERE p.pole_id = $1`,
      [poleId]
    );
    if (!prevRes.rowCount) {
      const err = new Error('Poste no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = prevRes.rows[0];

    await client.query(
      `UPDATE poles SET pole_status_id = $1, updated_at = now() WHERE pole_id = $2`,
      [statusId, poleId]
    );

    const newCodeRes = await client.query(
      `SELECT status_code FROM pole_statuses WHERE pole_status_id = $1`,
      [statusId]
    );

    await createSystemEvent(client, {
      organizationId: prev.organization_id,
      eventCode: 'maintenance_required',
      severityCode: 'info',
      poleId,
      zoneId: prev.zone_id,
      title: `Estado cambiado en ${prev.pole_code}`,
      description: reason || `Estado actualizado a ${newCodeRes.rows[0]?.status_code}`,
      metadata: { action: 'status_changed', from: prev.previous_code, to: newCodeRes.rows[0]?.status_code },
      ipAddress
    });

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: 'status_changed',
      previousData: { status_code: prev.previous_code },
      newData: { status_code: newCodeRes.rows[0]?.status_code },
      description: reason || 'Cambio de estado'
    });

    return { pole_id: poleId, status_code: newCodeRes.rows[0]?.status_code };
  });
}

/* =========================================================
 * Actualizar estado actual (pole_current_state)
 * ========================================================= */

const CURRENT_STATE_FIELDS = [
  'light_intensity_percent', 'is_night_mode', 'motion_detected', 'power_watts',
  'thermal_active', 'night_vision_active', 'communication_online', 'risk_score'
];

export async function updateCurrentState(poleId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const exists = await client.query(`SELECT pole_id FROM pole_current_state WHERE pole_id = $1`, [poleId]);
    if (!exists.rowCount) {
      await client.query(
        `INSERT INTO pole_current_state (pole_id, light_intensity_percent, communication_online)
         VALUES ($1, 0, true)`,
        [poleId]
      );
    }

    const prevRes = await client.query(`SELECT * FROM pole_current_state WHERE pole_id = $1`, [poleId]);
    const previous = prevRes.rows[0];

    const sets = [];
    const params = [];
    const newData = {};

    for (const field of CURRENT_STATE_FIELDS) {
      if (payload[field] !== undefined) {
        params.push(payload[field]);
        sets.push(`${field} = $${params.length}`);
        newData[field] = payload[field];
      }
    }
    if (!sets.length) return { pole_id: poleId, updated: false };

    sets.push('updated_at = now()');
    sets.push('last_telemetry_at = now()');
    params.push(poleId);

    await client.query(
      `UPDATE pole_current_state SET ${sets.join(', ')} WHERE pole_id = $${params.length}`,
      params
    );

    if (newData.light_intensity_percent !== undefined) {
      await logPoleAction(client, {
        poleId,
        userId,
        ipAddress,
        action: 'intensity_changed',
        previousData: { light_intensity_percent: previous?.light_intensity_percent },
        newData: { light_intensity_percent: newData.light_intensity_percent },
        description: `Intensidad actualizada a ${newData.light_intensity_percent}%.`
      });
    }

    return { pole_id: poleId, updated: true };
  });
}

/* =========================================================
 * Baja lógica
 * ========================================================= */

export async function softDeletePole(poleId, { reason }, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const prevRes = await client.query(
      `SELECT pole_id, organization_id, pole_code, deleted_at FROM poles WHERE pole_id = $1`,
      [poleId]
    );
    if (!prevRes.rowCount) {
      const err = new Error('Poste no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const prev = prevRes.rows[0];

    if (prev.deleted_at) {
      return { pole_id: poleId, already_disabled: true };
    }

    const disabledId = await getCatalog(client, 'pole_statuses', 'status_code', 'pole_status_id', 'disabled');

    await client.query(
      `UPDATE poles
          SET deleted_at = now(),
              pole_status_id = COALESCE($1, pole_status_id),
              updated_at = now()
        WHERE pole_id = $2`,
      [disabledId, poleId]
    );

    await createSystemEvent(client, {
      organizationId: prev.organization_id,
      eventCode: 'maintenance_required',
      severityCode: 'low',
      poleId,
      title: `Poste dado de baja: ${prev.pole_code}`,
      description: reason || 'Baja lógica',
      metadata: { action: 'pole_disabled', reason },
      ipAddress
    });

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: 'pole_disabled',
      previousData: { deleted_at: prev.deleted_at },
      newData: { deleted_at: 'now()' },
      description: reason || 'Baja lógica del poste'
    });

    return { pole_id: poleId, disabled: true };
  });
}

/* =========================================================
 * Listados auxiliares
 * ========================================================= */

export async function getPoleEvents(poleId, { limit } = {}) {
  const client = await pool.connect();
  try {
    return await listPoleEvents(client, poleId, { limit });
  } finally {
    client.release();
  }
}

export async function getPoleMaintenance(poleId, { limit } = {}) {
  const client = await pool.connect();
  try {
    return await listMaintenanceReports(client, poleId, { limit });
  } finally {
    client.release();
  }
}

export async function getPoleTelemetry(poleId, { limit } = {}) {
  const client = await pool.connect();
  try {
    return await listTelemetry(client, poleId, { limit });
  } finally {
    client.release();
  }
}

export async function getPoleAudit(poleId, options = {}) {
  const client = await pool.connect();
  try {
    return await listPoleAudit(client, poleId, options);
  } finally {
    client.release();
  }
}

/* =========================================================
 * Simulaciones
 * ========================================================= */

const SIMULATION_MAP = {
  lamp_failure: {
    eventCode: 'lamp_failure',
    severity: 'high',
    statusCode: 'failure',
    intensity: 0,
    title: 'Falla de luminaria simulada',
    risk: 70,
    needsMaintenance: { type: 'lamp_off', priority: 2, title: 'Poste apagado' }
  },
  low_illumination: {
    eventCode: 'low_illumination',
    severity: 'medium',
    statusCode: 'low_light',
    intensity: 30,
    title: 'Baja iluminación simulada',
    risk: 40,
    needsMaintenance: { type: 'low_light', priority: 3, title: 'Baja iluminación' }
  },
  motion_detected: {
    eventCode: 'motion_detected',
    severity: 'low',
    statusCode: 'active',
    intensity: 70,
    motion_detected: true,
    title: 'Movimiento detectado',
    risk: 25
  },
  help_button_pressed: {
    eventCode: 'help_button_pressed',
    severity: 'critical',
    statusCode: 'active',
    intensity: 100,
    title: 'Botón de ayuda presionado',
    risk: 95
  },
  camera_obstructed: {
    eventCode: 'camera_obstructed',
    severity: 'high',
    statusCode: 'active',
    intensity: 100,
    title: 'Cámara obstruida',
    risk: 70,
    needsMaintenance: { type: 'camera_obstructed', priority: 2, title: 'Cámara obstruida' }
  },
  aggressive_motion: {
    eventCode: 'aggressive_motion',
    severity: 'high',
    statusCode: 'active',
    intensity: 100,
    night_vision: true,
    thermal: true,
    title: 'Movimiento brusco detectado',
    risk: 80
  },
  scream_detected: {
    eventCode: 'scream_detected',
    severity: 'high',
    statusCode: 'active',
    intensity: 100,
    title: 'Grito o sonido anormal',
    risk: 80
  },
  possible_weapon: {
    eventCode: 'possible_weapon',
    severity: 'critical',
    statusCode: 'active',
    intensity: 100,
    thermal: true,
    title: 'Posible objeto peligroso detectado',
    risk: 90
  },
  offline: {
    eventCode: 'maintenance_required',
    severity: 'medium',
    statusCode: 'offline',
    intensity: 0,
    communication_online: false,
    title: 'Poste sin conexión',
    risk: 50
  },
  restore_normal: {
    eventCode: 'maintenance_required',
    severity: 'info',
    statusCode: 'active',
    intensity: 70,
    motion_detected: false,
    thermal: false,
    night_vision: false,
    communication_online: true,
    title: 'Restaurar estado normal',
    risk: 5
  },
  energy_saving: {
    eventCode: 'maintenance_required',
    severity: 'info',
    statusCode: 'active',
    intensity: 30,
    title: 'Modo ahorro activado',
    risk: 5
  },
  thermal_activated: {
    eventCode: 'thermal_activated',
    severity: 'medium',
    statusCode: 'active',
    intensity: 100,
    thermal: true,
    title: 'Visión térmica activada',
    risk: 60
  },
  night_vision_activated: {
    eventCode: 'thermal_activated',
    severity: 'low',
    statusCode: 'active',
    intensity: 100,
    night_vision: true,
    title: 'Visión nocturna activada',
    risk: 30
  }
};

export async function simulatePoleEvent(poleId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const poleRes = await client.query(
      `SELECT p.pole_id, p.organization_id, p.zone_id, p.pole_code,
              pm.has_camera, pm.has_thermal_vision, pm.has_night_vision
         FROM poles p
         JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
        WHERE p.pole_id = $1`,
      [poleId]
    );
    if (!poleRes.rowCount) {
      const err = new Error('Poste no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const pole = poleRes.rows[0];

    const sim = SIMULATION_MAP[payload.simulation_type];
    if (!sim) {
      const err = new Error(`Simulación desconocida: ${payload.simulation_type}`);
      err.statusCode = 400;
      throw err;
    }

    // Actualizar pole_statuses
    const statusId = await getCatalog(client, 'pole_statuses', 'status_code', 'pole_status_id', sim.statusCode);
    if (statusId) {
      await client.query(
        `UPDATE poles SET pole_status_id = $1, updated_at = now() WHERE pole_id = $2`,
        [statusId, poleId]
      );
    }

    // Asegurar pole_current_state
    await client.query(
      `INSERT INTO pole_current_state (pole_id, light_intensity_percent, communication_online)
       VALUES ($1, 0, true)
       ON CONFLICT (pole_id) DO NOTHING`,
      [poleId]
    );

    await client.query(
      `UPDATE pole_current_state
          SET light_intensity_percent = COALESCE($2, light_intensity_percent),
              motion_detected = COALESCE($3, motion_detected),
              thermal_active = COALESCE($4, thermal_active),
              night_vision_active = COALESCE($5, night_vision_active),
              communication_online = COALESCE($6, communication_online),
              risk_score = COALESCE($7, risk_score),
              last_telemetry_at = now(),
              updated_at = now()
        WHERE pole_id = $1`,
      [
        poleId,
        sim.intensity ?? null,
        sim.motion_detected ?? null,
        sim.thermal ?? null,
        sim.night_vision ?? null,
        sim.communication_online ?? null,
        sim.risk ?? null
      ]
    );

    // Evento
    const ev = await createSystemEvent(client, {
      organizationId: pole.organization_id,
      eventCode: sim.eventCode,
      severityCode: sim.severity,
      poleId,
      zoneId: pole.zone_id,
      title: sim.title,
      description: payload.description || sim.title,
      riskScore: sim.risk ?? 0,
      metadata: { action: 'simulation', simulation_type: payload.simulation_type },
      ipAddress
    });

    // pole_current_state.last_event_id
    await client.query(
      `UPDATE pole_current_state SET last_event_id = $1 WHERE pole_id = $2`,
      [ev.event_id, poleId]
    );

    // Lighting command
    if (sim.intensity !== undefined && sim.intensity !== null) {
      await issueLightingCommand(client, {
        poleId,
        targetIntensityPercent: sim.intensity,
        reason: sim.title,
        requestedByEventId: ev.event_id
      });
    }

    // Reporte de mantenimiento si aplica
    if (sim.needsMaintenance) {
      const mtTypeId = await getCatalog(
        client, 'maintenance_report_types', 'type_code',
        'maintenance_report_type_id', sim.needsMaintenance.type
      );
      const pendingId = await getCatalog(
        client, 'maintenance_statuses', 'status_code',
        'maintenance_status_id', 'pending'
      );
      if (mtTypeId && pendingId) {
        await client.query(
          `INSERT INTO maintenance_reports (
             organization_id, maintenance_report_type_id, pole_id, zone_id,
             related_event_id, title, description, priority, maintenance_status_id
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            pole.organization_id, mtTypeId, poleId, pole.zone_id, ev.event_id,
            sim.needsMaintenance.title,
            payload.description || sim.title,
            sim.needsMaintenance.priority,
            pendingId
          ]
        );
      }
    }

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: `sim_${payload.simulation_type}`,
      newData: { simulation_type: payload.simulation_type, intensity: sim.intensity },
      description: payload.description || sim.title
    });

    return { pole_id: poleId, event_id: ev.event_id, simulation_type: payload.simulation_type };
  });
}

/* =========================================================
 * Reporte de mantenimiento directo (no por simulación)
 * ========================================================= */

export async function createMaintenanceReport(poleId, payload, { userId = null, ipAddress = null } = {}) {
  return withTransaction(async (client) => {
    const poleRes = await client.query(
      `SELECT pole_id, organization_id, zone_id, pole_code FROM poles WHERE pole_id = $1`,
      [poleId]
    );
    if (!poleRes.rowCount) {
      const err = new Error('Poste no encontrado.');
      err.statusCode = 404;
      throw err;
    }
    const pole = poleRes.rows[0];

    const typeCode = payload.report_type_code || 'other';
    const typeId = await getCatalog(client, 'maintenance_report_types', 'type_code', 'maintenance_report_type_id', typeCode);
    if (!typeId) {
      const err = new Error(`Tipo de reporte desconocido: ${typeCode}`);
      err.statusCode = 400;
      throw err;
    }

    const statusCode = payload.maintenance_status_code || 'pending';
    const statusId = await getCatalog(client, 'maintenance_statuses', 'status_code', 'maintenance_status_id', statusCode);
    if (!statusId) {
      const err = new Error(`Estado de mantenimiento desconocido: ${statusCode}`);
      err.statusCode = 400;
      throw err;
    }

    const priority = Math.max(1, Math.min(5, Number(payload.priority) || 3));

    const evt = await createSystemEvent(client, {
      organizationId: pole.organization_id,
      eventCode: 'maintenance_required',
      severityCode: priority <= 2 ? 'high' : (priority === 3 ? 'medium' : 'low'),
      poleId,
      zoneId: pole.zone_id,
      title: payload.title || 'Mantenimiento requerido',
      description: payload.description || null,
      metadata: { action: 'maintenance_report_created', type: typeCode, priority },
      ipAddress
    });

    const insert = await client.query(
      `INSERT INTO maintenance_reports (
         organization_id, maintenance_report_type_id, pole_id, zone_id,
         created_by_user_id, related_event_id,
         title, description, priority, maintenance_status_id
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING maintenance_report_id, reported_at`,
      [
        pole.organization_id, typeId, poleId, pole.zone_id,
        userId, evt.event_id,
        payload.title || 'Mantenimiento requerido',
        payload.description || null,
        priority, statusId
      ]
    );

    await logPoleAction(client, {
      poleId,
      userId,
      ipAddress,
      action: 'maintenance_report_created',
      newData: { report_type_code: typeCode, priority, status_code: statusCode },
      description: payload.title || 'Reporte de mantenimiento creado'
    });

    return {
      maintenance_report_id: insert.rows[0].maintenance_report_id,
      event_id: evt.event_id
    };
  });
}

/* =========================================================
 * Catálogos
 * ========================================================= */

export async function getCatalogs() {
  const client = await pool.connect();
  try {
    const [models, statuses, zones, organizations, gatewayPoles, mtTypes, mtStatuses] = await Promise.all([
      client.query(`SELECT pole_model_id, model_code, model_name, has_camera, is_gateway,
                           has_microphone, has_speaker, has_help_button, has_thermal_vision,
                           has_night_vision, has_edge_ai
                      FROM pole_models ORDER BY model_code`),
      client.query(`SELECT pole_status_id, status_code, status_name FROM pole_statuses ORDER BY status_code`),
      client.query(`SELECT zone_id, organization_id, zone_code, zone_name, zone_type
                      FROM zones ORDER BY zone_name`),
      client.query(`SELECT organization_id, organization_name FROM organizations ORDER BY organization_name`),
      client.query(`SELECT p.pole_id, p.pole_code, p.public_label, p.organization_id
                      FROM poles p
                      JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
                     WHERE p.deleted_at IS NULL AND pm.has_camera = true
                     ORDER BY p.pole_code`),
      client.query(`SELECT maintenance_report_type_id, type_code, type_name FROM maintenance_report_types ORDER BY type_code`),
      client.query(`SELECT maintenance_status_id, status_code, status_name FROM maintenance_statuses ORDER BY status_code`)
    ]);
    return {
      pole_models: models.rows,
      pole_statuses: statuses.rows,
      zones: zones.rows,
      organizations: organizations.rows,
      gateway_poles: gatewayPoles.rows,
      maintenance_report_types: mtTypes.rows,
      maintenance_statuses: mtStatuses.rows
    };
  } finally {
    client.release();
  }
}
