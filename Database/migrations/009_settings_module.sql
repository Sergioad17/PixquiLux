-- =========================================================
-- Módulo Configuración (PixquiLux)
-- Parámetros generales del sistema, reglas operativas y
-- trazabilidad de cambios de configuración.
--   - system_settings: clave/valor JSONB por organización.
--   - settings_audit_logs: bitácora fina de cambios de config.
-- No se permite eliminar ni editar registros de auditoría.
-- =========================================================

SET search_path TO alumbrado, public;

CREATE TABLE IF NOT EXISTS system_settings (
  setting_id          BIGSERIAL    PRIMARY KEY,
  organization_id     INTEGER      NOT NULL,
  setting_key         VARCHAR(100) NOT NULL,
  setting_value       JSONB        NOT NULL,
  setting_group       VARCHAR(60)  NOT NULL,
  description         TEXT,
  is_active           BOOLEAN      DEFAULT true,
  updated_by_user_id  BIGINT       NULL,
  created_at          TIMESTAMPTZ  DEFAULT now(),
  updated_at          TIMESTAMPTZ  DEFAULT now(),
  UNIQUE (organization_id, setting_key)
);

CREATE INDEX IF NOT EXISTS idx_system_settings_org_group
  ON system_settings (organization_id, setting_group);
CREATE INDEX IF NOT EXISTS idx_system_settings_key
  ON system_settings (setting_key);

CREATE TABLE IF NOT EXISTS settings_audit_logs (
  settings_audit_log_id BIGSERIAL    PRIMARY KEY,
  organization_id       INTEGER      NOT NULL,
  user_id               BIGINT       NULL,
  setting_key           VARCHAR(100),
  action                VARCHAR(80)  NOT NULL,
  previous_data         JSONB        NULL,
  new_data              JSONB        NULL,
  description           TEXT         NOT NULL,
  created_at            TIMESTAMPTZ  DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_settings_audit_org_created
  ON settings_audit_logs (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_settings_audit_key
  ON settings_audit_logs (setting_key);
CREATE INDEX IF NOT EXISTS idx_settings_audit_user
  ON settings_audit_logs (user_id);

-- =========================================================
-- Valores por defecto para la organización 1.
-- Se insertan solo si no existen (idempotente).
-- =========================================================

INSERT INTO system_settings (organization_id, setting_key, setting_value, setting_group, description) VALUES
  (1, 'general.parameters', '{"systemName":"PixquiLux","publicName":"PixquiLux","mode":"simulacion","language":"es","dateFormat":"DD/MM/YYYY","distanceUnit":"metros","energyUnit":"kWh","timezone":"America/Mexico_City","logoUrl":"","location":""}', 'general', 'Parámetros generales del sistema'),
  (1, 'auth.google', '{"enabled":true,"allowedDomains":[],"autoCreateUsers":true,"newUsersPending":true,"defaultRoleCode":"citizen","sessionTimeoutMinutes":120,"onlyVerifiedEmails":true}', 'auth', 'Configuración de inicio de sesión con Google'),
  (1, 'notifications.config', '{"channels":{"app":true,"push":false,"email":false,"sms":false},"events":{"help_button":true,"no_response":true,"out_of_route":true,"unmonitored_zone":true,"critical_alert":true,"smart_pole_offline":true,"gateway_offline":true,"critical_maintenance":true,"critical_diagnostic":true},"rules":{"notifyTrustedOnEmergency":true,"notifyTrustedOnNoResponse":true,"notifyTrustedOnOutOfRoute":true,"notifySafeArrival":false,"notifyAdminsOnCriticalAlert":true,"notifyMaintenanceOnCriticalFault":true}}', 'notifications', 'Reglas y canales de notificación'),
  (1, 'alerts.rules', '{"riskLow":25,"riskMedium":50,"riskHigh":75,"riskCritical":90,"noResponseSeconds":120,"helpButtonPriority":"critica","cameraObstructedPriority":"alta","poleOffRoutePriority":"alta","requireNoteToCloseCritical":true,"requireHumanReviewDangerousObject":true,"requireHumanReviewScream":true}', 'alerts', 'Reglas generales de alertas'),
  (1, 'diagnostics.rules', '{"engineActive":true,"mode":"rules_based","frequency":"cada_15_min","avoidDuplicates24h":true,"generators":{"poleOff":true,"lowLightRecurrent":true,"abnormalConsumption":true,"cameraObstructed":true,"criticalZone":true,"affectedRoute":true,"energySaving":true,"newPoleNeeded":true,"basicToSmart":true},"params":{"alertsForCriticalZone":5,"faultsForRecurrentPole":3,"maxConsumptionBeforeDiagnostic":500,"routePenaltyCriticalZone":40,"routePenaltyPoleOff":30,"penaltyUnmonitoredZone":25,"riskPointsHelpButton":50,"riskPointsNightMovement":20}}', 'diagnostics', 'Configuración del motor de diagnóstico inteligente'),
  (1, 'routes.config', '{"enabled":true,"useDijkstraRiskPenalty":true,"defaultPreference":"balanceada","avoidUnmonitoredByDefault":true,"onlyActivePolesByDefault":true,"trustedContactByDefault":true,"delayMarginPercent":20,"delayMarginMinutes":10,"maxOutOfRouteMeters":50,"maxNearestSafePoleMeters":120,"penaltyPoleOff":30,"penaltyLowLight":15,"penaltyActiveAlert":25,"penaltyCriticalAlert":50,"penaltyUnmonitoredZone":25,"bonusSmartPoleActive":10}', 'routes', 'Parámetros de trayecto seguro'),
  (1, 'energy.config', '{"savingIntensity":40,"motionIntensity":70,"safeRouteIntensity":80,"emergencyIntensity":100,"savingModeIfNoMotion":true,"noMotionSecondsToDim":90,"keepFullDuringEmergency":true,"secondsToNormalAfterEmergency":120,"detectAbnormalConsumption":true,"abnormalConsumptionThreshold":500,"createMaintenanceOnAbnormal":true}', 'energy', 'Configuración de ahorro energético'),
  (1, 'simulation.config', '{"active":true,"allow":{"poleFault":true,"helpButton":true,"cameraObstructed":true,"roughMovement":true,"scream":true,"dangerousObject":true,"outOfRoute":true,"unmonitoredZone":true,"energySaving":true}}', 'simulation', 'Configuración del modo simulación'),
  (1, 'security.config', '{"maxSessionMinutes":120,"requireVerifiedEmail":true,"blockInactiveUsers":true,"onlyAdminsInSettings":true,"logSensitiveActions":true,"blockPhysicalDelete":true,"logicalDeleteOnly":true,"requireNoteForCriticalActions":true,"readOnlyMode":false}', 'security', 'Parámetros de seguridad del sistema'),
  (1, 'roles.permissions', '{}', 'roles', 'Matriz de permisos por rol (overrides sobre la matriz base)')
ON CONFLICT (organization_id, setting_key) DO NOTHING;
