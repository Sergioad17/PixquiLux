-- Demo backend schema for PixquiLux frontend integration
CREATE TABLE IF NOT EXISTS pix_zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  monitored BOOLEAN NOT NULL,
  x NUMERIC NOT NULL,
  y NUMERIC NOT NULL,
  width NUMERIC NOT NULL,
  height NUMERIC NOT NULL,
  risk TEXT NOT NULL,
  heat_level TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pix_poles (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('basic','smart')),
  zone_id TEXT NOT NULL REFERENCES pix_zones(id),
  status TEXT NOT NULL CHECK (status IN ('active','low_light','failure','alert','offline')),
  light_intensity INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  x NUMERIC NOT NULL,
  y NUMERIC NOT NULL,
  last_connection TEXT NOT NULL,
  last_event TEXT NOT NULL,
  is_gateway BOOLEAN NOT NULL,
  is_simulated BOOLEAN NOT NULL,
  communication TEXT NOT NULL,
  devices JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE IF NOT EXISTS pix_alert_seq START 7;
CREATE TABLE IF NOT EXISTS pix_alerts (
  alert_code TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  zone TEXT NOT NULL,
  pole_id TEXT NOT NULL,
  risk TEXT NOT NULL,
  time_text TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE IF NOT EXISTS pix_log_seq START 5;
CREATE TABLE IF NOT EXISTS pix_logs (
  log_code TEXT PRIMARY KEY,
  time_text TEXT NOT NULL,
  event TEXT NOT NULL,
  description TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE IF NOT EXISTS pix_maintenance_seq START 4;
CREATE TABLE IF NOT EXISTS pix_maintenance (
  mt_code TEXT PRIMARY KEY,
  pole_id TEXT NOT NULL,
  zone TEXT NOT NULL,
  fault TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  report_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pix_routes (
  id BIGSERIAL PRIMARY KEY,
  active INTEGER NOT NULL,
  completed_today INTEGER NOT NULL,
  confirmed_arrivals INTEGER NOT NULL,
  warning_routes INTEGER NOT NULL,
  avoided_zones TEXT[] NOT NULL,
  recommendation JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pix_diagnostics (
  diag_code TEXT PRIMARY KEY,
  priority TEXT NOT NULL,
  message TEXT NOT NULL,
  reason TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pix_energy (
  id BIGSERIAL PRIMARY KEY,
  saving_percent INTEGER NOT NULL,
  saving_mode_poles INTEGER NOT NULL,
  boosted_poles INTEGER NOT NULL,
  emergency_poles INTEGER NOT NULL,
  daily_consumption_kwh INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

TRUNCATE pix_energy, pix_diagnostics, pix_routes, pix_maintenance, pix_logs, pix_alerts, pix_poles, pix_zones RESTART IDENTITY CASCADE;

INSERT INTO pix_zones (id, name, monitored, x, y, width, height, risk, heat_level) VALUES
('Z-001', 'Entrada principal', true, 8, 62, 24, 24, 'bajo', 'bajo'),
('Z-002', 'Biblioteca', true, 34, 34, 20, 22, 'medio', 'medio'),
('Z-003', 'Estacionamiento', true, 58, 14, 32, 30, 'alto', 'alto'),
('Z-004', 'Parque', true, 48, 52, 20, 24, 'medio', 'medio'),
('Z-005', 'Parada', true, 72, 56, 18, 20, 'medio', 'alto'),
('Z-006', 'Calle secundaria', true, 22, 68, 24, 18, 'bajo', 'bajo'),
('Z-007', 'Zona no monitoreada', false, 4, 10, 22, 20, 'alto', 'critico');

INSERT INTO pix_poles (id, label, type, zone_id, status, light_intensity, risk_level, latitude, longitude, x, y, last_connection, last_event, is_gateway, is_simulated, communication, devices) VALUES
('P-001','Entrada A-01','basic','Z-001','active',30,'bajo',19.433200,-99.133400,14,70,'Hace 1 min','Sin eventos recientes',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-002','Entrada A-02','basic','Z-001','active',40,'bajo',19.433000,-99.133100,24,74,'Hace 2 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-003','Biblio B-01','smart','Z-002','alert',100,'alto',19.432700,-99.132800,38,46,'Hace 1 min','Movimiento brusco detectado',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":true,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-004','Biblio B-02','basic','Z-002','low_light',40,'medio',19.432800,-99.132500,48,42,'Hace 3 min','Baja iluminación',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-005','Est N-01','smart','Z-003','failure',0,'critico',19.433700,-99.132200,64,24,'Hace 12 min','Cámara obstruida',true,true,'intermittent','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-006','Est N-02','basic','Z-003','offline',0,'alto',19.433500,-99.132000,74,28,'Hace 20 min','Poste sin comunicación',false,true,'offline','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-007','Parque P-01','basic','Z-004','active',30,'bajo',19.432200,-99.133400,54,64,'Hace 1 min','Sin movimiento',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-008','Parque P-02','smart','Z-004','active',70,'medio',19.432000,-99.133000,62,58,'Hace 50 s','Movimiento detectado',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-009','Parada S-01','basic','Z-005','low_light',40,'medio',19.431200,-99.133600,78,68,'Hace 2 min','Consumo eléctrico anormal',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-010','Calle C-01','basic','Z-006','active',30,'bajo',19.432900,-99.134300,28,82,'Hace 2 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-011','Calle C-02','smart','Z-006','active',70,'medio',19.432800,-99.134000,36,78,'Hace 1 min','Ruta segura activa',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-012','Perímetro X-01','basic','Z-007','offline',0,'alto',19.434000,-99.135000,12,18,'Hace 35 min','Sin cobertura',false,true,'offline','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":false,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}');

INSERT INTO pix_alerts (alert_code, type, zone, pole_id, risk, time_text, status) VALUES
('AL-001', 'Poste apagado', 'Estacionamiento', 'P-006', 'Crítico', '21:14', 'Abierta'),
('AL-002', 'Baja iluminación', 'Biblioteca', 'P-004', 'Medio', '20:46', 'En revisión'),
('AL-003', 'Consumo eléctrico anormal', 'Parada', 'P-009', 'Alto', '20:31', 'Abierta'),
('AL-004', 'Botón de ayuda presionado', 'Biblioteca', 'P-003', 'Crítico', '20:11', 'Abierta'),
('AL-005', 'Cámara obstruida', 'Estacionamiento', 'P-005', 'Alto', '19:58', 'En revisión'),
('AL-006', 'Zona no monitoreada', 'Zona no monitoreada', 'P-012', 'Alto', '19:21', 'Abierta');

INSERT INTO pix_logs (log_code, time_text, event, description, target) VALUES
('LG-001', '21:14', 'Alerta generada', 'Poste P-006 reportado sin comunicación.', 'Estacionamiento'),
('LG-002', '21:02', 'Luz aumentada al 100%', 'Escalamiento por botón de ayuda.', 'Biblioteca'),
('LG-003', '20:48', 'Trayecto seguro iniciado', 'Ruta Entrada principal -> Parada.', 'Ruta segura'),
('LG-004', '20:30', 'Mantenimiento actualizado', 'Ticket MT-002 en revisión.', 'Poste P-005');

INSERT INTO pix_maintenance (mt_code, pole_id, zone, fault, priority, status, report_date) VALUES
('MT-001', 'P-006', 'Estacionamiento', 'Sin comunicación', 'Crítica', 'Pendiente', '2026-05-18'),
('MT-002', 'P-005', 'Estacionamiento', 'Cámara obstruida', 'Alta', 'En revisión', '2026-05-18'),
('MT-003', 'P-009', 'Parada', 'Baja iluminación', 'Media', 'Pendiente', '2026-05-17');

INSERT INTO pix_routes (active, completed_today, confirmed_arrivals, warning_routes, avoided_zones, recommendation) VALUES
(3, 14, 13, 2, ARRAY['Estacionamiento','Zona no monitoreada'], '{"path":["Entrada principal","Biblioteca","Parque","Parada"],"distance":"1.2 km","eta":"14 min","safetyLevel":"Ruta recomendada","reason":"Mayor iluminación y postes activos en línea."}');

INSERT INTO pix_diagnostics (diag_code, priority, message, reason, action, target) VALUES
('DG-001', 'Alta', 'La zona Estacionamiento presenta alertas recurrentes durante la noche.', 'Fallas repetidas y cámaras obstruidas.', 'Inspección nocturna y refuerzo de cobertura.', 'Zona Estacionamiento'),
('DG-002', 'Alta', 'El poste P-006 no reporta conexión y permanece apagado.', 'Sin enlace Zigbee y consumo en cero.', 'Revisar comunicación y driver LED.', 'Poste P-006'),
('DG-003', 'Media', 'La ruta por Zona no monitoreada fue penalizada por riesgo.', 'Cobertura insuficiente de postes activos.', 'Evitar la zona en trayectos nocturnos.', 'Ruta segura principal'),
('DG-004', 'Media', 'Se recomienda instalar un poste inteligente adicional en Parada.', 'Concentración de alertas de bajo nivel.', 'Actualizar infraestructura con gateway y cámara.', 'Zona Parada');

INSERT INTO pix_energy (saving_percent, saving_mode_poles, boosted_poles, emergency_poles, daily_consumption_kwh) VALUES
(28, 5, 3, 2, 184);
