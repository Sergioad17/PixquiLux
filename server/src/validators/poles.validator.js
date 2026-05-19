/**
 * Validaciones del módulo Postes.
 * Cada función devuelve { ok, errors[] } o lanza un error con statusCode.
 */

const SIMULATION_TYPES = new Set([
  'lamp_failure',
  'low_illumination',
  'motion_detected',
  'help_button_pressed',
  'camera_obstructed',
  'aggressive_motion',
  'scream_detected',
  'possible_weapon',
  'offline',
  'restore_normal',
  'energy_saving',
  'thermal_activated',
  'night_vision_activated'
]);

const SMART_ONLY_SIMULATIONS = new Set([
  'camera_obstructed',
  'aggressive_motion',
  'scream_detected',
  'possible_weapon',
  'thermal_activated',
  'night_vision_activated'
]);

const SMART_ONLY_DEVICES = new Set([
  'ptz_camera', 'thermal_camera', 'microphone', 'speaker',
  'cellular_modem', 'edge_ai'
]);

function isFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return false;
  return Number.isFinite(Number(value));
}

export function validateCreatePole(payload) {
  const errors = [];
  if (!payload) {
    return { ok: false, errors: ['Payload vacío.'] };
  }

  if (!payload.organization_id) errors.push('organization_id es obligatorio.');
  if (!payload.pole_code || String(payload.pole_code).trim() === '') errors.push('pole_code es obligatorio.');
  if (!payload.pole_model_id) errors.push('pole_model_id es obligatorio.');
  if (!payload.pole_status_id) errors.push('pole_status_id es obligatorio.');
  if (!isFiniteNumber(payload.latitude)) errors.push('latitude es obligatoria y numérica.');
  if (!isFiniteNumber(payload.longitude)) errors.push('longitude es obligatoria y numérica.');
  if (isFiniteNumber(payload.latitude) && (payload.latitude < -90 || payload.latitude > 90)) {
    errors.push('latitude debe estar entre -90 y 90.');
  }
  if (isFiniteNumber(payload.longitude) && (payload.longitude < -180 || payload.longitude > 180)) {
    errors.push('longitude debe estar entre -180 y 180.');
  }
  if (payload.coverage_radius_m !== undefined && payload.coverage_radius_m !== null) {
    if (!isFiniteNumber(payload.coverage_radius_m) || Number(payload.coverage_radius_m) <= 0) {
      errors.push('coverage_radius_m debe ser un número mayor a 0.');
    }
  }
  if (payload.initial_intensity_percent !== undefined && payload.initial_intensity_percent !== null) {
    const v = Number(payload.initial_intensity_percent);
    if (!Number.isFinite(v) || v < 0 || v > 100) {
      errors.push('initial_intensity_percent debe estar entre 0 y 100.');
    }
  }

  if (Array.isArray(payload.devices)) {
    for (const dev of payload.devices) {
      if (!dev?.type_code) {
        errors.push('Cada dispositivo requiere type_code.');
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

export function validateUpdatePole(payload) {
  const errors = [];
  if (!payload) return { ok: false, errors: ['Payload vacío.'] };

  if (payload.latitude !== undefined && payload.latitude !== null) {
    if (!isFiniteNumber(payload.latitude) || payload.latitude < -90 || payload.latitude > 90) {
      errors.push('latitude inválida.');
    }
  }
  if (payload.longitude !== undefined && payload.longitude !== null) {
    if (!isFiniteNumber(payload.longitude) || payload.longitude < -180 || payload.longitude > 180) {
      errors.push('longitude inválida.');
    }
  }
  if (payload.coverage_radius_m !== undefined && payload.coverage_radius_m !== null) {
    if (!isFiniteNumber(payload.coverage_radius_m) || Number(payload.coverage_radius_m) <= 0) {
      errors.push('coverage_radius_m debe ser mayor a 0.');
    }
  }
  return { ok: errors.length === 0, errors };
}

export function validateSimulation(payload, { isSmartPole }) {
  const errors = [];
  if (!payload?.simulation_type) {
    errors.push('simulation_type es obligatorio.');
  } else if (!SIMULATION_TYPES.has(payload.simulation_type)) {
    errors.push(`simulation_type desconocido: ${payload.simulation_type}`);
  } else if (!isSmartPole && SMART_ONLY_SIMULATIONS.has(payload.simulation_type)) {
    errors.push(`La simulación "${payload.simulation_type}" solo aplica a postes inteligentes.`);
  }
  return { ok: errors.length === 0, errors };
}

export function validateDelete(payload) {
  const errors = [];
  if (!payload?.reason || String(payload.reason).trim() === '') {
    errors.push('reason (motivo de baja) es obligatorio.');
  }
  return { ok: errors.length === 0, errors };
}

export function validateDevicesForModel(devices, { isSmart }) {
  const errors = [];
  if (!Array.isArray(devices)) return { ok: true, errors };

  if (!isSmart) {
    for (const dev of devices) {
      if (SMART_ONLY_DEVICES.has(dev?.type_code)) {
        errors.push(`El dispositivo "${dev.type_code}" no es válido en un poste básico.`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export const constants = {
  SIMULATION_TYPES,
  SMART_ONLY_SIMULATIONS,
  SMART_ONLY_DEVICES
};
