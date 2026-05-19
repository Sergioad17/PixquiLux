-- =========================================================
-- Bitácora global del sistema (PixquiLux)
-- Registra todas las acciones importantes de:
--   postes, alertas, trayecto seguro, diagnóstico,
--   mantenimiento, mapa, energía, notificaciones y sistema.
-- No se permite eliminar ni editar registros históricos.
-- =========================================================

SET search_path TO alumbrado, public;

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

-- Índices solicitados para consultas frecuentes de la bitácora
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

-- Índices auxiliares útiles para línea de tiempo y filtros adicionales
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
