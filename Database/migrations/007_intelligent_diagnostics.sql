CREATE TABLE IF NOT EXISTS intelligent_diagnostics (
  diagnostic_id BIGSERIAL PRIMARY KEY,
  organization_id INTEGER NOT NULL,
  diagnostic_type VARCHAR(50) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  risk_score SMALLINT NOT NULL,
  risk_level VARCHAR(20) NOT NULL,
  priority SMALLINT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'nuevo',
  pole_id INTEGER NULL,
  zone_id INTEGER NULL,
  related_event_id BIGINT NULL,
  related_route_session_id BIGINT NULL,
  related_maintenance_report_id BIGINT NULL,
  recommended_action TEXT NOT NULL,
  module_impact VARCHAR(80) NOT NULL,
  route_penalty SMALLINT DEFAULT 0,
  maintenance_priority SMALLINT DEFAULT 3,
  energy_recommendation TEXT NULL,
  model_mode VARCHAR(30) NOT NULL DEFAULT 'rules_based',
  confidence_percent NUMERIC(5,2),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ NULL,
  resolved_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS diagnostic_audit_logs (
  diagnostic_audit_log_id BIGSERIAL PRIMARY KEY,
  diagnostic_id BIGINT NOT NULL REFERENCES intelligent_diagnostics(diagnostic_id) ON DELETE CASCADE,
  user_id BIGINT NULL,
  action VARCHAR(80) NOT NULL,
  previous_data JSONB,
  new_data JSONB,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prediction_logs (
  prediction_log_id BIGSERIAL PRIMARY KEY,
  organization_id INTEGER NOT NULL,
  model_mode VARCHAR(30) NOT NULL,
  input_context JSONB NOT NULL,
  output_prediction JSONB NOT NULL,
  risk_score SMALLINT NOT NULL,
  risk_level VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intdiag_org_status_created ON intelligent_diagnostics(organization_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intdiag_pole ON intelligent_diagnostics(pole_id);
CREATE INDEX IF NOT EXISTS idx_intdiag_zone ON intelligent_diagnostics(zone_id);
CREATE INDEX IF NOT EXISTS idx_intdiag_event ON intelligent_diagnostics(related_event_id);
CREATE INDEX IF NOT EXISTS idx_intdiag_risk_priority ON intelligent_diagnostics(risk_level, priority);
CREATE INDEX IF NOT EXISTS idx_diag_audit_diag_created ON diagnostic_audit_logs(diagnostic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_predlog_org_created ON prediction_logs(organization_id, created_at DESC);
