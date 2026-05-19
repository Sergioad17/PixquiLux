const TYPE_GROUP = {
  lamp_off: 'alumbrado', low_light: 'alumbrado', lamp_damaged: 'alumbrado',
  flickering: 'alumbrado', lamp_no_response: 'alumbrado', wrong_intensity: 'alumbrado',
  pir_failure: 'sensor', ldr_failure: 'sensor', current_anomaly: 'sensor', sensor_no_response: 'sensor',
  camera_obstructed: 'camara', camera_offline: 'camara', night_vision_failure: 'camara',
  thermal_failure: 'camara', microphone_failure: 'camara', speaker_failure: 'camara',
  intercom_failure: 'camara', help_button_failure: 'camara',
  pole_no_connection: 'comunicacion', zigbee_no_response: 'comunicacion',
  gateway_no_communication: 'comunicacion', modem_no_connection: 'comunicacion',
  high_consumption: 'energia', power_anomaly: 'energia', power_failure: 'energia',
  pole_100_unjustified: 'energia',
  physical_damage: 'infraestructura', vandalism: 'infraestructura', cabinet_open: 'infraestructura',
  pole_tilted: 'infraestructura', exposed_wiring: 'infraestructura',
  device_failure: 'sensor', other: 'otro'
};

const GROUP_TONE = {
  alumbrado: 'warn',
  sensor: 'soft',
  camara: 'neutral',
  comunicacion: 'soft',
  energia: 'warn',
  infraestructura: 'critical',
  otro: 'neutral'
};

function MaintenanceTypeBadge({ code, name }) {
  const group = TYPE_GROUP[code] || 'otro';
  const tone = GROUP_TONE[group] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`} title={name || code}>
      {name || code || 'N/A'}
    </span>
  );
}

export default MaintenanceTypeBadge;
