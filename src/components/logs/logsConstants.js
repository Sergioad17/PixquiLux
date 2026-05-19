// Catálogos compartidos del módulo Bitácora. Centralizar evita duplicar
// etiquetas y mantiene consistencia entre tabla, filtros, badges y modal.

export const MODULE_LABEL = {
  inicio: 'Inicio',
  mapa: 'Mapa',
  postes: 'Postes',
  alertas: 'Alertas',
  trayecto_seguro: 'Trayecto Seguro',
  diagnostico: 'Diagnóstico',
  mantenimiento: 'Mantenimiento',
  energia: 'Energía',
  sistema: 'Sistema',
  notificaciones: 'Notificaciones'
};

export const SOURCE_LABEL = {
  system: 'Sistema',
  auto: 'Automático',
  user: 'Usuario',
  simulation: 'Simulación',
  sensor: 'Sensor',
  camera: 'Cámara'
};

export const SEVERITY_TONE = {
  info: 'soft',
  low: 'soft',
  medium: 'warn',
  high: 'critical',
  critical: 'critical'
};

export const SEVERITY_LABEL = {
  info: 'Informativo',
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
  critical: 'Crítico'
};

// Acciones más comunes generadas por el resto del sistema. Si llega una
// no listada, se muestra tal cual con primera letra mayúscula.
export const ACTION_LABEL = {
  // Postes
  pole_created: 'Poste registrado',
  pole_updated: 'Poste editado',
  pole_deleted: 'Poste dado de baja',
  pole_status_changed: 'Cambio de estado',
  pole_intensity_changed: 'Cambio de intensidad',
  pole_offline: 'Poste sin conexión',
  pole_restored: 'Poste restaurado',
  gateway_changed: 'Gateway modificado',
  device_added: 'Dispositivo agregado',
  device_disabled: 'Dispositivo desactivado',
  // Alumbrado / Energía
  light_up_movement: 'Luz subida por movimiento',
  light_up_emergency: 'Luz subida por emergencia',
  light_down_saving: 'Luz bajada por ahorro',
  low_light_detected: 'Baja iluminación detectada',
  power_anomaly: 'Consumo eléctrico anormal',
  lamp_failure: 'Falla de luminaria',
  // Alertas
  alert_created: 'Alerta generada',
  alert_acknowledged: 'Alerta reconocida',
  alert_in_review: 'Alerta en revisión',
  alert_resolved: 'Alerta resuelta',
  alert_false_positive: 'Falso positivo',
  severity_changed: 'Cambio de severidad',
  lighting_command_from_alert: 'Iluminación desde alerta',
  status_open: 'Reapertura de alerta',
  status_acknowledged: 'Alerta reconocida',
  status_in_review: 'Alerta en revisión',
  status_resolved: 'Alerta resuelta',
  status_false_positive: 'Falso positivo',
  // Seguridad
  help_button_pressed: 'Botón de ayuda',
  rough_motion: 'Movimiento brusco',
  camera_blocked: 'Cámara obstruida',
  abnormal_sound: 'Sonido anormal',
  possible_dangerous_object: 'Objeto peligroso',
  night_vision_on: 'Visión nocturna activada',
  thermal_on: 'Visión térmica activada',
  horn_simulated: 'Bocina simulada',
  // Trayecto Seguro
  route_calculated: 'Ruta calculada',
  route_started: 'Trayecto iniciado',
  route_check_in_ok: 'Confirmación de bienestar',
  route_delay: 'Retraso detectado',
  route_deviation: 'Salida de ruta',
  route_entered_unmonitored_zone: 'Zona no monitoreada',
  route_emergency: 'Emergencia activada',
  route_recalculated: 'Ruta recalculada',
  route_finished: 'Trayecto finalizado',
  route_cancelled: 'Trayecto cancelado',
  // Diagnóstico
  diagnostic_generated: 'Diagnóstico generado',
  diagnostic_reviewed: 'Diagnóstico revisado',
  diagnostic_applied: 'Diagnóstico aplicado',
  diagnostic_discarded: 'Diagnóstico descartado',
  zone_marked_critical: 'Zona marcada crítica',
  route_penalized: 'Ruta penalizada',
  maintenance_suggested: 'Mantenimiento sugerido',
  energy_saving_suggested: 'Ahorro energético recomendado',
  // Mantenimiento
  maintenance_created: 'Reporte creado',
  maintenance_assigned: 'Reporte asignado',
  maintenance_in_review: 'Reporte en revisión',
  maintenance_attended: 'Reporte atendido',
  maintenance_closed: 'Reporte cerrado',
  maintenance_created_from_alert: 'Mantenimiento desde alerta',
  maintenance_created_from_diagnostic: 'Mantenimiento desde diagnóstico',
  // Notificaciones
  trusted_contact_notified: 'Contacto notificado',
  notification_simulated: 'Notificación simulada',
  notification_failed: 'Notificación fallida',
  notification_read: 'Notificación leída'
};

export function actionLabel(code) {
  if (!code) return '—';
  if (ACTION_LABEL[code]) return ACTION_LABEL[code];
  // Fallback humano: "alert_resolved" → "Alert resolved"
  const s = String(code).replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatTimeShort(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateShort(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
}
