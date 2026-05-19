-- =========================================================
-- PixquiLux - 20 postes adicionales dispersos por Ciudad Mante
-- Cubre esquema normalizado (poles + pole_current_state + devices
-- + route_nodes + route_edges) y esquema legacy (pix_poles).
-- Idempotente.
-- =========================================================

SET search_path TO alumbrado, public;

-- ---------------------------------------------------------
-- 1. Postes normalizados + estado + dispositivos + nodos de ruta
-- ---------------------------------------------------------
DO $$
DECLARE
    v_org      INTEGER;
    v_basic    SMALLINT;
    v_smart    SMALLINT;
    v_devstat  SMALLINT;
    v_pole_id  INTEGER;
    v_status   SMALLINT;
    v_zone     INTEGER;
    r          RECORD;
BEGIN
    SELECT organization_id INTO v_org FROM organizations WHERE organization_name = 'Prototipo PixquiLux';
    SELECT pole_model_id INTO v_basic FROM pole_models WHERE model_code = 'basic_monitoring';
    SELECT pole_model_id INTO v_smart FROM pole_models WHERE model_code = 'smart_gateway_ai_thermal';
    SELECT device_status_id INTO v_devstat FROM device_statuses WHERE status_code = 'active';
    IF v_org IS NULL THEN RAISE NOTICE 'Falta organización base (migración 001/002).'; RETURN; END IF;

    FOR r IN
        SELECT * FROM (VALUES
            ('P-101','Centro Plaza',      'smart','active',     'Z-PARQUE',  22.736500,-98.971800, 70,true ,false,32.0,false,false,true , 10),
            ('P-102','Av. Hidalgo 1',     'basic','active',     'Z-CALLE-N', 22.737800,-98.972600, 30,true ,false,13.0,false,false,true ,  8),
            ('P-103','Av. Hidalgo 2',     'basic','low_light',  'Z-CALLE-N', 22.738900,-98.973400, 30,true ,false,11.0,false,false,true , 35),
            ('P-104','Mercado Municipal', 'smart','active',     'Z-PARQUE',  22.735100,-98.970300, 70,true ,true ,31.0,false,false,true , 25),
            ('P-105','Hospital General',  'smart','active',     'Z-EST',     22.733600,-98.969400,100,false,true ,38.0,true ,true ,true , 20),
            ('P-106','Secundaria 1',      'basic','active',     'Z-PASILLO', 22.732400,-98.970800, 30,true ,false,12.5,false,false,true ,  8),
            ('P-107','Col. Pemex 1',      'basic','offline',    'Z-CALLE-N', 22.731200,-98.972000,  0,true ,false, 0.0,false,false,false, 60),
            ('P-108','Col. Pemex 2',      'basic','active',     'Z-CALLE-N', 22.730500,-98.973200, 30,true ,false,12.0,false,false,true , 10),
            ('P-109','Blvr. Mante 1',     'smart','active',     'Z-ENTRADA', 22.739500,-98.975000, 70,true ,false,30.0,false,false,true , 12),
            ('P-110','Blvr. Mante 2',     'basic','failure',    'Z-ENTRADA', 22.740600,-98.976200,  0,true ,false, 0.0,false,false,true , 80),
            ('P-111','Parque Mante',      'smart','active',     'Z-PARQUE',  22.741800,-98.974000, 70,true ,true ,33.0,false,false,true , 18),
            ('P-112','Río Mante',         'basic','maintenance','Z-PASILLO', 22.742900,-98.972800, 40,true ,false,14.0,false,false,true , 40),
            ('P-113','Terminal Camionera','smart','active',     'Z-EST',     22.734800,-98.978500, 70,true ,true ,32.0,false,false,true , 22),
            ('P-114','Col. Magisterio',   'basic','active',     'Z-CALLE-N', 22.733900,-98.980000, 30,true ,false,12.0,false,false,true ,  9),
            ('P-115','Col. Linda Vista',  'basic','low_light',  'Z-PASILLO', 22.732700,-98.981500, 30,true ,false,11.5,false,false,true , 38),
            ('P-116','Salida Sur',        'basic','active',     'Z-ENTRADA', 22.728800,-98.974600, 30,true ,false,12.5,false,false,true , 10),
            ('P-117','Salida Norte',      'basic','active',     'Z-ENTRADA', 22.744000,-98.971000, 30,true ,false,12.0,false,false,true , 10),
            ('P-118','Unidad Deportiva',  'smart','active',     'Z-PARQUE',  22.737000,-98.967500, 70,true ,true ,31.5,false,false,true , 15),
            ('P-119','Col. Las Flores',   'basic','offline',    'Z-CALLE-N', 22.735900,-98.966000,  0,true ,false, 0.0,false,false,false, 55),
            ('P-120','Periférico Sur',    'basic','active',     'Z-PASILLO', 22.730000,-98.968500, 30,true ,false,12.0,false,false,true , 12)
        ) AS t(code,label,model,status,zone_code,lat,lon,intensity,night,motion,watts,thermal,nvision,comm,risk)
    LOOP
        SELECT pole_status_id INTO v_status FROM pole_statuses WHERE status_code = r.status;
        SELECT zone_id INTO v_zone FROM zones WHERE organization_id = v_org AND zone_code = r.zone_code;

        INSERT INTO poles (organization_id, zone_id, pole_model_id, pole_status_id, pole_code,
                           public_label, latitude, longitude, installation_date, mesh_address,
                           coverage_radius_m, is_simulated)
        VALUES (v_org, v_zone,
                CASE WHEN r.model = 'smart' THEN v_smart ELSE v_basic END,
                v_status, r.code, r.label, r.lat, r.lon,
                CURRENT_DATE - INTERVAL '30 days',
                'MESH-' || r.code,
                CASE WHEN r.model = 'smart' THEN 60 ELSE 35 END, true)
        ON CONFLICT (organization_id, pole_code) DO NOTHING
        RETURNING pole_id INTO v_pole_id;

        IF v_pole_id IS NULL THEN
            CONTINUE; -- ya existía, no duplicar
        END IF;

        INSERT INTO pole_current_state (pole_id, light_intensity_percent, is_night_mode, motion_detected,
                                        power_watts, thermal_active, night_vision_active,
                                        communication_online, risk_score, last_telemetry_at)
        VALUES (v_pole_id, r.intensity, r.night, r.motion, r.watts, r.thermal, r.nvision, r.comm, r.risk, now())
        ON CONFLICT (pole_id) DO NOTHING;

        INSERT INTO devices (pole_id, device_type_id, device_status_id, device_code, is_simulated)
        SELECT v_pole_id, dt.device_type_id, v_devstat, r.code || '-' || dt.type_code, true
          FROM device_types dt
         WHERE dt.type_code IN (
                CASE WHEN r.model = 'smart' THEN dt.type_code ELSE dt.type_code END
              )
           AND dt.type_code IN (
                'led_lamp','ldr','pir','current_sensor','help_button','zigbee_radio'
              )
        ON CONFLICT (pole_id, device_code) DO NOTHING;

        IF r.model = 'smart' THEN
            INSERT INTO devices (pole_id, device_type_id, device_status_id, device_code, is_simulated)
            SELECT v_pole_id, dt.device_type_id, v_devstat, r.code || '-' || dt.type_code, true
              FROM device_types dt
             WHERE dt.type_code IN ('ptz_camera','thermal_camera','microphone','speaker','cellular_modem','edge_ai')
            ON CONFLICT (pole_id, device_code) DO NOTHING;
        END IF;

        INSERT INTO route_nodes (organization_id, zone_id, pole_id, node_code, node_name,
                                 latitude, longitude, is_monitored, is_active)
        VALUES (v_org, v_zone, v_pole_id, 'N-' || r.code, r.label, r.lat, r.lon, true, true)
        ON CONFLICT (organization_id, node_code) DO NOTHING;
    END LOOP;
END $$;

-- ---------------------------------------------------------
-- 2. Conexiones (route_edges) - grafo conectado y con alternativas
-- ---------------------------------------------------------
DO $$
DECLARE
    v_org INTEGER;
    pair  RECORD;
    a_id  INTEGER;
    b_id  INTEGER;
BEGIN
    SELECT organization_id INTO v_org FROM organizations WHERE organization_name = 'Prototipo PixquiLux';
    IF v_org IS NULL THEN RETURN; END IF;

    FOR pair IN
        SELECT * FROM (VALUES
            -- cadena principal entre los nuevos postes
            ('N-P-101','N-P-102',150, 110, 5),
            ('N-P-102','N-P-103',150, 110,12),
            ('N-P-103','N-P-111',180, 130,15),
            ('N-P-101','N-P-104',170, 120,10),
            ('N-P-104','N-P-105',160, 115,12),
            ('N-P-105','N-P-113',190, 140,15),
            ('N-P-106','N-P-108',160, 115, 8),
            ('N-P-107','N-P-108',120,  90,30),
            ('N-P-106','N-P-120',170, 125,10),
            ('N-P-109','N-P-110',160, 115,40),
            ('N-P-110','N-P-111',150, 110,20),
            ('N-P-111','N-P-117',200, 150,12),
            ('N-P-111','N-P-112',150, 110,25),
            ('N-P-113','N-P-114',180, 130,10),
            ('N-P-114','N-P-115',170, 125,22),
            ('N-P-116','N-P-108',190, 140,12),
            ('N-P-118','N-P-104',180, 130,12),
            ('N-P-119','N-P-118',200, 150,30),
            ('N-P-120','N-P-115',210, 155,15),
            ('N-P-102','N-P-109',190, 140,10),
            -- puentes con los postes originales (migración 005)
            ('N-P-101','N-P-001',160, 120, 8),
            ('N-P-104','N-P-004',170, 125,10),
            ('N-P-109','N-P-002',180, 130,10),
            ('N-P-106','N-P-005',170, 125,12)
        ) AS t(from_code,to_code,distance_m,avg_time,risk)
    LOOP
        SELECT route_node_id INTO a_id FROM route_nodes WHERE organization_id = v_org AND node_code = pair.from_code;
        SELECT route_node_id INTO b_id FROM route_nodes WHERE organization_id = v_org AND node_code = pair.to_code;
        IF a_id IS NULL OR b_id IS NULL THEN CONTINUE; END IF;

        INSERT INTO route_edges (organization_id, origin_node_id, destination_node_id,
                                 distance_m, average_time_sec, base_risk_score, is_monitored, is_active)
        VALUES (v_org, a_id, b_id, pair.distance_m, pair.avg_time, pair.risk, true, true)
        ON CONFLICT (organization_id, origin_node_id, destination_node_id) DO NOTHING;

        INSERT INTO route_edges (organization_id, origin_node_id, destination_node_id,
                                 distance_m, average_time_sec, base_risk_score, is_monitored, is_active)
        VALUES (v_org, b_id, a_id, pair.distance_m, pair.avg_time, pair.risk, true, true)
        ON CONFLICT (organization_id, origin_node_id, destination_node_id) DO NOTHING;
    END LOOP;
END $$;

-- ---------------------------------------------------------
-- 3. Postes legacy (pix_poles) para que se vean en el mapa
-- ---------------------------------------------------------
INSERT INTO public.pix_poles
  (id, label, type, zone_id, status, light_intensity, risk_level, latitude, longitude, x, y,
   last_connection, last_event, is_gateway, is_simulated, communication, devices)
VALUES
('P-101','Centro Plaza','smart','Z-004','active',70,'bajo',22.736500,-98.971800,52,40,'Hace 1 min','Ruta segura activa',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-102','Av. Hidalgo 1','basic','Z-006','active',30,'bajo',22.737800,-98.972600,30,80,'Hace 2 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-103','Av. Hidalgo 2','basic','Z-006','low_light',30,'medio',22.738900,-98.973400,34,84,'Hace 3 min','Baja iluminación',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-104','Mercado Municipal','smart','Z-004','active',70,'medio',22.735100,-98.970300,56,46,'Hace 1 min','Movimiento detectado',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-105','Hospital General','smart','Z-003','active',100,'medio',22.733600,-98.969400,66,30,'Hace 30 s','Vigilancia activa',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":true,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-106','Secundaria 1','basic','Z-005','active',30,'bajo',22.732400,-98.970800,70,58,'Hace 2 min','Sin movimiento',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-107','Col. Pemex 1','basic','Z-006','offline',0,'alto',22.731200,-98.972000,40,86,'Hace 25 min','Poste sin comunicación',false,true,'offline','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-108','Col. Pemex 2','basic','Z-006','active',30,'bajo',22.730500,-98.973200,44,90,'Hace 1 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-109','Blvr. Mante 1','smart','Z-001','active',70,'bajo',22.739500,-98.975000,12,58,'Hace 1 min','Ruta segura activa',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-110','Blvr. Mante 2','basic','Z-001','failure',0,'critico',22.740600,-98.976200,16,54,'Hace 14 min','Falla de luminaria',false,true,'intermittent','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-111','Parque Mante','smart','Z-004','active',70,'medio',22.741800,-98.974000,50,50,'Hace 45 s','Movimiento detectado',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-112','Río Mante','basic','Z-005','low_light',40,'medio',22.742900,-98.972800,74,60,'Hace 6 min','En mantenimiento',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-113','Terminal Camionera','smart','Z-003','active',70,'medio',22.734800,-98.978500,62,26,'Hace 1 min','Vigilancia activa',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-114','Col. Magisterio','basic','Z-006','active',30,'bajo',22.733900,-98.980000,26,76,'Hace 2 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-115','Col. Linda Vista','basic','Z-005','low_light',30,'medio',22.732700,-98.981500,76,64,'Hace 4 min','Baja iluminación',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-116','Salida Sur','basic','Z-001','active',30,'bajo',22.728800,-98.974600,10,66,'Hace 2 min','Sin eventos recientes',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-117','Salida Norte','basic','Z-001','active',30,'bajo',22.744000,-98.971000,14,62,'Hace 1 min','Sin eventos recientes',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-118','Unidad Deportiva','smart','Z-004','active',70,'bajo',22.737000,-98.967500,54,44,'Hace 50 s','Movimiento detectado',true,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":true,"nightVision":true,"thermalVision":false,"microphone":true,"speaker":true,"edgeAI":true,"modem4G":true}'),
('P-119','Col. Las Flores','basic','Z-006','offline',0,'alto',22.735900,-98.966000,38,82,'Hace 30 min','Poste sin comunicación',false,true,'offline','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}'),
('P-120','Periférico Sur','basic','Z-005','active',30,'bajo',22.730000,-98.968500,72,62,'Hace 2 min','Ahorro activo',false,true,'online','{"led":true,"ldr":true,"pir":true,"currentSensor":true,"helpButton":true,"zigbee":true,"camera":false,"nightVision":false,"thermalVision":false,"microphone":false,"speaker":false,"edgeAI":false,"modem4G":false}')
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- FIN
-- =========================================================
