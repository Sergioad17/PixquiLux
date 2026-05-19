function createRuleResult(type, title, description, context = {}) {
  return {
    diagnostic_type: type,
    title,
    description,
    context
  };
}

export function buildDiagnosticsFromData({ poles = [], zonesById = new Map(), alertsByPole = new Map(), alertsByZone = new Map(), pendingMaintenanceByPole = new Map(), recentDiagnosticsByTarget = new Set() }) {
  const diagnostics = [];

  for (const pole of poles) {
    const zone = zonesById.get(pole.zone_id) || null;
    const poleAlerts = alertsByPole.get(pole.pole_id) || [];
    const zoneAlerts = alertsByZone.get(pole.zone_id) || [];
    const pendingMaintenance = pendingMaintenanceByPole.get(pole.pole_id) || 0;
    const keyBase = `${pole.pole_id}:${pole.zone_id || 'na'}`;

    if (pole.status_code === 'failure') {
      const dedupeKey = `pole_off:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'poste_apagado',
          `Poste ${pole.pole_code} apagado`,
          'Se detecta poste apagado con posible riesgo para seguridad y trayectos.',
          { pole, zone, poleOff: true, pendingMaintenance: pendingMaintenance > 0, affectsSafeRoute: true, zoneRecentAlerts: zoneAlerts.length > 0 }
        ));
      }
    }

    if (Number(pole.light_intensity_percent || 0) < 40 && pole.status_code !== 'failure') {
      const dedupeKey = `low_light:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'baja_iluminacion',
          `Baja iluminacion en ${pole.pole_code}`,
          'La intensidad de luz se encuentra por debajo del umbral recomendado.',
          { pole, zone, lowLight: true, pendingMaintenance: pendingMaintenance > 0, zoneRecentAlerts: zoneAlerts.length > 0 }
        ));
      }
    }

    if (pole.communication_online === false) {
      const dedupeKey = `offline:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'sin_comunicacion',
          `Sin comunicación en ${pole.pole_code}`,
          'El poste no reporta telemetría reciente y requiere revisión.',
          { pole, zone, communicationOffline: true, pendingMaintenance: pendingMaintenance > 0 }
        ));
      }
    }

    if (Number(pole.power_watts || 0) > Number(pole.expected_power_watts || 140)) {
      const dedupeKey = `abnormal_consumption:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'consumo_anormal',
          `Consumo anormal en ${pole.pole_code}`,
          'El consumo eléctrico supera el consumo esperado para el perfil del poste.',
          {
            pole,
            zone,
            abnormalConsumption: true,
            highIntensityWithoutMotion: Number(pole.light_intensity_percent || 0) >= 95 && !pole.motion_detected,
            zoneRecentAlerts: zoneAlerts.length > 0
          }
        ));
      }
    }

    const hasCameraObstructed = poleAlerts.some((a) => a.event_code === 'camera_obstructed');
    if (hasCameraObstructed) {
      const dedupeKey = `camera_obstructed:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'camara_obstruida',
          `Cámara obstruida en ${pole.pole_code}`,
          'La zona puede tener menor confiabilidad de monitoreo; requiere revisión humana.',
          { pole, zone, cameraObstructed: true, zoneUnmonitored: !zone?.is_monitored, zoneRecentAlerts: zoneAlerts.length > 0, affectsSafeRoute: true }
        ));
      }
    }

    const helpPressed = poleAlerts.some((a) => a.event_code === 'help_button_pressed');
    if (helpPressed) {
      const dedupeKey = `help_button:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'boton_ayuda',
          `Botón de ayuda activado en ${pole.pole_code}`,
          'Evento que requiere revisión inmediata y priorización crítica.',
          { pole, zone, helpButtonActive: true, zoneRecentAlerts: true, affectsSafeRoute: true }
        ));
      }
    }

    if (pendingMaintenance >= 2) {
      const dedupeKey = `repeated_failures:${keyBase}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'fallas_repetidas',
          `Fallas repetidas en ${pole.pole_code}`,
          'Se identifican reportes recurrentes de mantenimiento para el mismo poste.',
          { pole, zone, repeatedFailures: true, pendingMaintenance: true }
        ));
      }
    }
  }

  for (const zone of zonesById.values()) {
    if (!zone.is_monitored) {
      const dedupeKey = `zone_unmonitored:na:${zone.zone_id}`;
      if (!recentDiagnosticsByTarget.has(dedupeKey)) {
        diagnostics.push(createRuleResult(
          'zona_no_monitoreada',
          `Zona no monitoreada: ${zone.zone_name}`,
          'La zona no cuenta con cobertura suficiente y puede incrementar riesgo en rutas.',
          { zone, zoneUnmonitored: true, affectsSafeRoute: true, zoneRecentAlerts: (alertsByZone.get(zone.zone_id) || []).length > 0 }
        ));
      }
    }
  }

  return diagnostics;
}
