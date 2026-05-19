/**
 * Acciones colaterales del módulo Mantenimiento sobre Postes y Dispositivos.
 * - Cuando un reporte cambia de estado (en proceso / atendido), el poste y los
 *   dispositivos pueden actualizarse para reflejar la realidad operativa.
 * - Estas funciones son idempotentes y NO fallan si faltan tablas o catálogos.
 */

async function getPoleStatusId(client, code) {
  const { rows } = await client.query(`SELECT pole_status_id FROM pole_statuses WHERE status_code = $1`, [code]);
  return rows[0]?.pole_status_id ?? null;
}

async function getDeviceStatusId(client, code) {
  const { rows } = await client.query(`SELECT device_status_id FROM device_statuses WHERE status_code = $1`, [code]);
  return rows[0]?.device_status_id ?? null;
}

const MAINTENANCE_TYPE_CODES = new Set([
  'lamp_off', 'lamp_damaged', 'flickering', 'lamp_no_response', 'physical_damage',
  'vandalism', 'cabinet_open', 'pole_tilted', 'exposed_wiring', 'pole_no_connection',
  'gateway_no_communication', 'modem_no_connection'
]);

const CAMERA_TYPE_CODES = new Set([
  'camera_obstructed', 'camera_offline', 'night_vision_failure', 'thermal_failure'
]);

const SENSOR_TYPE_CODES = new Set([
  'pir_failure', 'ldr_failure', 'current_anomaly', 'sensor_no_response',
  'microphone_failure', 'speaker_failure', 'intercom_failure', 'help_button_failure'
]);

/**
 * Marca un poste en estado de "mantenimiento" cuando se abre un reporte que
 * implica intervención física. Devuelve { previous_status_id } o null.
 */
export async function markPoleUnderMaintenance(client, { poleId, typeCode }) {
  if (!poleId || !MAINTENANCE_TYPE_CODES.has(typeCode)) return null;
  const maintenanceId = await getPoleStatusId(client, 'maintenance');
  if (!maintenanceId) return null;

  const prev = await client.query(`SELECT pole_status_id FROM poles WHERE pole_id = $1`, [poleId]);
  const previousStatusId = prev.rows[0]?.pole_status_id ?? null;
  if (previousStatusId === maintenanceId) return null;

  await client.query(
    `UPDATE poles SET pole_status_id = $2, updated_at = now() WHERE pole_id = $1`,
    [poleId, maintenanceId]
  );
  return { previous_status_id: previousStatusId };
}

/**
 * Restaura el poste a estado "active" cuando se atiende o se cierra un
 * reporte de luminaria/comunicación.
 */
export async function restorePoleActive(client, { poleId, typeCode }) {
  if (!poleId) return null;
  const isPoleType = MAINTENANCE_TYPE_CODES.has(typeCode);
  if (!isPoleType) return null;

  const activeId = await getPoleStatusId(client, 'active');
  if (!activeId) return null;

  await client.query(
    `UPDATE poles SET pole_status_id = $2, updated_at = now() WHERE pole_id = $1`,
    [poleId, activeId]
  );
  await client.query(
    `UPDATE pole_current_state
        SET light_intensity_percent = CASE WHEN light_intensity_percent < 50 THEN 70 ELSE light_intensity_percent END,
            communication_online = true,
            risk_score = GREATEST(0, LEAST(risk_score, 20)),
            updated_at = now()
      WHERE pole_id = $1`,
    [poleId]
  );
  return { restored: true };
}

/**
 * Marca dispositivos relacionados (cámara o sensores) en mantenimiento o los
 * restaura. typeCode determina qué familia se ajusta.
 */
export async function updateDeviceStatusByType(client, { poleId, typeCode, action }) {
  if (!poleId) return null;
  const targetStatusCode = action === 'restore' ? 'active' : 'maintenance';
  const statusId = await getDeviceStatusId(client, targetStatusCode);
  if (!statusId) return null;

  let deviceCodes = null;
  if (CAMERA_TYPE_CODES.has(typeCode)) {
    deviceCodes = ['ptz_camera', 'thermal_camera'];
  } else if (SENSOR_TYPE_CODES.has(typeCode)) {
    deviceCodes = ['pir', 'ldr', 'current_sensor', 'microphone', 'speaker', 'help_button'];
  }
  if (!deviceCodes) return null;

  const res = await client.query(
    `UPDATE devices d
        SET device_status_id = $1, updated_at = now()
       FROM device_types dt
      WHERE d.device_type_id = dt.device_type_id
        AND d.pole_id = $2
        AND dt.type_code = ANY($3::text[])
      RETURNING d.device_id`,
    [statusId, poleId, deviceCodes]
  );
  return { affected: res.rowCount };
}
