export async function ensureDiagnosticsTables(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS intelligent_diagnostics (
      diagnostic_id BIGSERIAL PRIMARY KEY,
      organization_id BIGINT NOT NULL,
      diagnostic_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      risk_score INTEGER NOT NULL DEFAULT 0,
      risk_level TEXT NOT NULL DEFAULT 'bajo',
      priority INTEGER NOT NULL DEFAULT 4,
      status TEXT NOT NULL DEFAULT 'nuevo',
      pole_id BIGINT,
      zone_id BIGINT,
      related_event_id BIGINT,
      related_route_session_id BIGINT,
      related_maintenance_report_id BIGINT,
      recommended_action TEXT,
      module_impact TEXT,
      route_penalty INTEGER NOT NULL DEFAULT 0,
      maintenance_priority TEXT,
      energy_recommendation TEXT,
      model_mode TEXT NOT NULL DEFAULT 'rules_based',
      confidence_percent NUMERIC(5,2),
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      reviewed_at TIMESTAMPTZ,
      resolved_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_intelligent_diagnostics_org_status
      ON intelligent_diagnostics (organization_id, status);
    CREATE INDEX IF NOT EXISTS idx_intelligent_diagnostics_event
      ON intelligent_diagnostics (related_event_id);
    CREATE INDEX IF NOT EXISTS idx_intelligent_diagnostics_zone
      ON intelligent_diagnostics (zone_id);
    CREATE INDEX IF NOT EXISTS idx_intelligent_diagnostics_pole
      ON intelligent_diagnostics (pole_id);
    CREATE INDEX IF NOT EXISTS idx_intelligent_diagnostics_created_at
      ON intelligent_diagnostics (created_at DESC);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS prediction_logs (
      prediction_log_id BIGSERIAL PRIMARY KEY,
      organization_id BIGINT NOT NULL,
      model_mode TEXT NOT NULL,
      input_context JSONB NOT NULL DEFAULT '{}'::jsonb,
      output_prediction JSONB NOT NULL DEFAULT '{}'::jsonb,
      risk_score INTEGER,
      risk_level TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_prediction_logs_org_created
      ON prediction_logs (organization_id, created_at DESC);
  `);
}

/**
 * Tablas y columnas necesarias para el módulo de Mantenimiento.
 * Idempotente: agrega columnas faltantes a maintenance_reports y
 * maintenance_work_orders, asegura catálogos de estado/tipo y crea la
 * tabla maintenance_audit_logs para trazabilidad fina.
 */
export async function ensureMaintenanceTables(pool) {
  await pool.query(`
    ALTER TABLE maintenance_reports
      ADD COLUMN IF NOT EXISTS related_diagnostic_id BIGINT NULL,
      ADD COLUMN IF NOT EXISTS assigned_to_user_id BIGINT NULL,
      ADD COLUMN IF NOT EXISTS source VARCHAR(30) NOT NULL DEFAULT 'manual',
      ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      ADD COLUMN IF NOT EXISTS scheduled_for DATE NULL,
      ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ NULL,
      ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ NULL,
      ADD COLUMN IF NOT EXISTS closure_note TEXT NULL,
      ADD COLUMN IF NOT EXISTS cancel_reason TEXT NULL,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
  `);

  await pool.query(`
    INSERT INTO maintenance_statuses (status_code, status_name) VALUES
      ('pending', 'Pendiente'),
      ('in_review', 'En revisión'),
      ('assigned', 'Asignado'),
      ('in_progress', 'En proceso'),
      ('completed', 'Atendido'),
      ('closed', 'Cerrado'),
      ('cancelled', 'Cancelado')
    ON CONFLICT (status_code) DO NOTHING;
  `);

  await pool.query(`
    INSERT INTO maintenance_report_types (type_code, type_name) VALUES
      ('lamp_off', 'Poste apagado'),
      ('low_light', 'Baja iluminación'),
      ('lamp_damaged', 'Luminaria dañada'),
      ('flickering', 'Luminaria parpadeando'),
      ('lamp_no_response', 'Luminaria no responde'),
      ('wrong_intensity', 'Intensidad incorrecta'),
      ('pir_failure', 'Sensor PIR con falla'),
      ('ldr_failure', 'Fotocelda LDR con falla'),
      ('current_anomaly', 'Sensor de corriente con lectura anormal'),
      ('sensor_no_response', 'Sensor sin respuesta'),
      ('camera_obstructed', 'Cámara obstruida'),
      ('camera_offline', 'Cámara fuera de servicio'),
      ('night_vision_failure', 'Visión nocturna con falla'),
      ('thermal_failure', 'Visión térmica con falla'),
      ('microphone_failure', 'Micrófono sin respuesta'),
      ('speaker_failure', 'Bocina sin respuesta'),
      ('intercom_failure', 'Intercomunicador con falla'),
      ('help_button_failure', 'Botón de ayuda con falla'),
      ('pole_no_connection', 'Poste sin conexión'),
      ('zigbee_no_response', 'Zigbee sin respuesta'),
      ('gateway_no_communication', 'Gateway sin comunicación'),
      ('modem_no_connection', 'Módem 4G sin conexión'),
      ('high_consumption', 'Consumo eléctrico alto'),
      ('power_anomaly', 'Consumo eléctrico anormal'),
      ('power_failure', 'Fallo de alimentación eléctrica'),
      ('pole_100_unjustified', 'Poste al 100% sin justificación'),
      ('physical_damage', 'Daño físico del poste'),
      ('vandalism', 'Vandalismo'),
      ('cabinet_open', 'Gabinete abierto o dañado'),
      ('pole_tilted', 'Poste inclinado'),
      ('exposed_wiring', 'Cableado expuesto'),
      ('device_failure', 'Falla de dispositivo'),
      ('other', 'Otro')
    ON CONFLICT (type_code) DO NOTHING;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS maintenance_audit_logs (
      maintenance_audit_log_id BIGSERIAL PRIMARY KEY,
      maintenance_report_id BIGINT NOT NULL,
      maintenance_work_order_id BIGINT NULL,
      user_id BIGINT NULL,
      action VARCHAR(80) NOT NULL,
      previous_data JSONB NULL,
      new_data JSONB NULL,
      description TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_maint_audit_report_created
      ON maintenance_audit_logs (maintenance_report_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_maint_audit_action
      ON maintenance_audit_logs (action);
    CREATE INDEX IF NOT EXISTS idx_maint_audit_user
      ON maintenance_audit_logs (user_id);

    CREATE INDEX IF NOT EXISTS idx_maintenance_reports_assigned
      ON maintenance_reports (assigned_to_user_id, maintenance_status_id);
    CREATE INDEX IF NOT EXISTS idx_maintenance_reports_event
      ON maintenance_reports (related_event_id);
    CREATE INDEX IF NOT EXISTS idx_maintenance_reports_diagnostic
      ON maintenance_reports (related_diagnostic_id);
    CREATE INDEX IF NOT EXISTS idx_maintenance_reports_source
      ON maintenance_reports (source);
  `);
}

/**
 * Módulo Configuración. Idempotente: replica 009_settings_module.sql
 * (system_settings + settings_audit_logs) y siembra los valores por
 * defecto de la organización 1 para que el apartado funcione aunque la
 * migración no se haya corrido manualmente.
 */
export async function ensureSettingsTables(pool) {
  await pool.query(`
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
  `);

  await pool.query(`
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
  `);
}

/**
 * Bitácora global del sistema. Idempotente: replica 008_system_audit_logs.sql
 * para que la app funcione aunque la migración no se haya corrido manualmente.
 */
export async function ensureSystemAuditLogsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS system_audit_logs (
      system_audit_log_id   BIGSERIAL PRIMARY KEY,
      organization_id       INTEGER     NOT NULL,
      user_id               BIGINT      NULL,
      module_name           VARCHAR(60) NOT NULL,
      action                VARCHAR(80) NOT NULL,
      entity_type           VARCHAR(60) NOT NULL,
      entity_id             BIGINT      NULL,
      pole_id               INTEGER     NULL,
      zone_id               INTEGER     NULL,
      event_id              BIGINT      NULL,
      route_session_id      BIGINT      NULL,
      maintenance_report_id BIGINT      NULL,
      diagnostic_id         BIGINT      NULL,
      description           TEXT        NOT NULL,
      previous_data         JSONB       NULL,
      new_data              JSONB       NULL,
      metadata              JSONB       NOT NULL DEFAULT '{}'::jsonb,
      source                VARCHAR(30) NOT NULL DEFAULT 'system',
      ip_address            VARCHAR(60) NULL,
      created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_org_created
      ON system_audit_logs (organization_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_module_created
      ON system_audit_logs (module_name, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_action
      ON system_audit_logs (action);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_pole
      ON system_audit_logs (pole_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_zone
      ON system_audit_logs (zone_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_event
      ON system_audit_logs (event_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_user
      ON system_audit_logs (user_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_entity
      ON system_audit_logs (entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_route_session
      ON system_audit_logs (route_session_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_maintenance
      ON system_audit_logs (maintenance_report_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_diagnostic
      ON system_audit_logs (diagnostic_id);
    CREATE INDEX IF NOT EXISTS idx_system_audit_logs_source
      ON system_audit_logs (source);
  `);
}
