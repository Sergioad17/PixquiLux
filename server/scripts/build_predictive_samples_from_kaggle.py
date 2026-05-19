import csv
import json
from pathlib import Path

INPUT_CSV = Path(r"C:\Users\sergi\.cache\kagglehub\datasets\vizeno\street-light-fault-prediction-dataset\versions\3\street_light_fault_prediction_dataset.csv")
OUTPUT_JSON = Path(r"c:\Users\sergi\Desktop\PixquiLux\server\examples\predictive-train-samples-kaggle.json")
MAX_SAMPLES = 2000

# fault_type mapping in this dataset:
# 0: no fault, 1: short circuit, 2: voltage surge, 3: bulb failure, 4: light flickering
BASE_BY_FAULT = {
    0: 18,
    1: 85,
    2: 78,
    3: 70,
    4: 60
}


def clamp(value, lo=0, hi=100):
    return max(lo, min(hi, int(round(value))))


def parse_float(value, default=0.0):
    try:
        return float(value)
    except Exception:
        return default


def to_sample(row):
    power = parse_float(row.get('power_consumption (Watts)'))
    voltage = parse_float(row.get('voltage_levels (Volts)'))
    current = parse_float(row.get('current_fluctuations (Amperes)'))
    env_current = parse_float(row.get('current_fluctuations_env (Amperes)'))
    temp = parse_float(row.get('temperature (Celsius)'))

    try:
        fault_type = int(row.get('fault_type', 0))
    except Exception:
        fault_type = 0

    weather = (row.get('environmental_conditions') or '').strip().lower()

    low_light = power < 75 or fault_type == 4
    pole_off = power < 25 or fault_type == 3
    communication_offline = current < 0.35 and fault_type in (1, 2, 3)
    abnormal_consumption = power > 170 or power < 35
    camera_obstructed = False
    help_button_active = False
    night_abrupt_movement = False
    possible_dangerous_object = False
    zone_recent_alerts = fault_type in (1, 2, 3, 4)
    zone_unmonitored = weather in ('rainy', 'storm', 'foggy') and fault_type != 0
    affects_safe_route = fault_type in (1, 2, 3, 4)
    pending_maintenance = fault_type in (2, 3, 4)
    repeated_failures = fault_type in (1, 2, 3)
    smart_support_nearby = weather == 'clear' and fault_type == 0
    good_lighting = power >= 95 and fault_type == 0
    low_alert_history_zone = fault_type == 0 and env_current < 0.3
    high_intensity_without_motion = power > 180

    context = {
        'lowLight': low_light,
        'poleOff': pole_off,
        'communicationOffline': communication_offline,
        'abnormalConsumption': abnormal_consumption,
        'cameraObstructed': camera_obstructed,
        'helpButtonActive': help_button_active,
        'nightAbruptMovement': night_abrupt_movement,
        'possibleDangerousObject': possible_dangerous_object,
        'zoneRecentAlerts': zone_recent_alerts,
        'zoneUnmonitored': zone_unmonitored,
        'affectsSafeRoute': affects_safe_route,
        'pendingMaintenance': pending_maintenance,
        'repeatedFailures': repeated_failures,
        'smartSupportNearby': smart_support_nearby,
        'goodLighting': good_lighting,
        'lowAlertHistoryZone': low_alert_history_zone,
        'highIntensityWithoutMotion': high_intensity_without_motion
    }

    risk = BASE_BY_FAULT.get(fault_type, 50)

    if abnormal_consumption:
        risk += 8
    if voltage < 215 or voltage > 245:
        risk += 10
    if current > 7:
        risk += 7
    if env_current > 0.8:
        risk += 6
    if temp > 40 or temp < 0:
        risk += 5
    if good_lighting:
        risk -= 6
    if smart_support_nearby:
        risk -= 4

    risk_score = clamp(risk)

    return {
        'context': context,
        'risk_score': risk_score
    }


def main():
    if not INPUT_CSV.exists():
        raise FileNotFoundError(f'CSV no encontrado: {INPUT_CSV}')

    samples = []
    with INPUT_CSV.open('r', encoding='utf-8', newline='') as f:
        reader = csv.DictReader(f)
        for row in reader:
            samples.append(to_sample(row))
            if len(samples) >= MAX_SAMPLES:
                break

    payload = {'samples': samples}
    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding='utf-8')

    print(f'Samples generadas: {len(samples)}')
    print(f'Archivo: {OUTPUT_JSON}')


if __name__ == '__main__':
    main()
