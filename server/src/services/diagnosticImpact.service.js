export function buildRouteImpact(diagnostics = []) {
  const penaltiesByZone = new Map();
  const penaltiesByPole = new Map();
  const reasons = [];

  for (const d of diagnostics) {
    if (d.status === 'resuelto') continue;
    if (d.zone_id && d.route_penalty > 0) {
      penaltiesByZone.set(d.zone_id, (penaltiesByZone.get(d.zone_id) || 0) + Number(d.route_penalty));
    }
    if (d.pole_id && d.route_penalty > 0) {
      penaltiesByPole.set(d.pole_id, (penaltiesByPole.get(d.pole_id) || 0) + Number(d.route_penalty));
    }
    if (d.route_penalty > 0) {
      reasons.push({
        diagnostic_id: d.diagnostic_id,
        risk_level: d.risk_level,
        title: d.title,
        zone_id: d.zone_id,
        pole_id: d.pole_id,
        route_penalty: d.route_penalty
      });
    }
  }

  return {
    penalties_by_zone: Object.fromEntries(penaltiesByZone),
    penalties_by_pole: Object.fromEntries(penaltiesByPole),
    reasons
  };
}

export function buildMapImpact(diagnostics = []) {
  const criticalZones = new Map();
  const activePoles = new Map();
  const heat = new Map();

  for (const d of diagnostics) {
    if (d.status === 'resuelto') continue;
    const score = Number(d.risk_score || 0);
    if (d.zone_id) {
      heat.set(d.zone_id, (heat.get(d.zone_id) || 0) + score);
      if (d.risk_level === 'critico' || d.risk_level === 'alto') {
        criticalZones.set(d.zone_id, {
          zone_id: d.zone_id,
          max_risk: Math.max(score, criticalZones.get(d.zone_id)?.max_risk || 0)
        });
      }
    }
    if (d.pole_id) {
      activePoles.set(d.pole_id, {
        pole_id: d.pole_id,
        risk_level: d.risk_level,
        risk_score: score,
        title: d.title
      });
    }
  }

  return {
    critical_zones: Array.from(criticalZones.values()),
    active_poles: Array.from(activePoles.values()),
    heat_map: Array.from(heat.entries()).map(([zone_id, risk_score]) => ({ zone_id: Number(zone_id), risk_score }))
  };
}

export function getAlertPriorityImpact(diagnostic) {
  const high = ['critico', 'alto'].includes(diagnostic.risk_level);
  return {
    increase_priority: high,
    suggested_priority: diagnostic.risk_level === 'critico' ? 1 : diagnostic.risk_level === 'alto' ? 2 : 3,
    requires_human_review: ['boton_ayuda', 'camara_obstruida'].includes(diagnostic.diagnostic_type)
  };
}

export function getMaintenanceImpact(diagnostic) {
  return {
    should_create_report: diagnostic.maintenance_priority <= 3,
    maintenance_priority: diagnostic.maintenance_priority,
    recommendation: diagnostic.recommended_action
  };
}
