import { MapPin, Lamp, Cctv, Wifi, WifiOff, Eye, Thermometer, Route, Gauge } from 'lucide-react';

function InfoRow({ icon, label, value }) {
  return (
    <div className="pole-info-row">
      <span className="pole-info-label">{icon}{label}</span>
      <span className="pole-info-value">{value}</span>
    </div>
  );
}

function AlertRelatedInfo({ alert }) {
  if (!alert) return null;
  const pole = alert.pole_state;

  return (
    <div className="pole-detail-grid">
      <section className="pole-detail-card">
        <h4>Contexto</h4>
        <InfoRow icon={<MapPin size={14} />} label="Zona" value={alert.zone_name || '—'} />
        <InfoRow icon={<Lamp size={14} />} label="Poste" value={alert.pole_code || '—'} />
        <InfoRow icon={<Route size={14} />} label="Ruta relacionada"
                 value={alert.route_session_id ? `#${alert.route_session_id}` : '—'} />
        <InfoRow icon={<Gauge size={14} />} label="Riesgo calculado" value={alert.risk_score ?? '—'} />
        <InfoRow icon={<Gauge size={14} />} label="Confianza"
                 value={alert.confidence_percent != null ? `${alert.confidence_percent}%` : '—'} />
      </section>

      <section className="pole-detail-card">
        <h4>Estado del poste</h4>
        {!pole ? (
          <p className="pole-tab-empty" style={{ padding: 12 }}>Sin información del poste.</p>
        ) : (
          <>
            <InfoRow icon={<Lamp size={14} />} label="Modelo" value={pole.model_name || '—'} />
            <InfoRow icon={<Cctv size={14} />} label="Cámara" value={pole.has_camera ? 'Sí' : 'No'} />
            <InfoRow icon={<Lamp size={14} />} label="Intensidad"
                     value={pole.light_intensity_percent != null ? `${pole.light_intensity_percent}%` : '—'} />
            <InfoRow icon={pole.communication_online ? <Wifi size={14} /> : <WifiOff size={14} />}
                     label="Comunicación" value={pole.communication_online ? 'En línea' : 'Sin conexión'} />
            <InfoRow icon={<Eye size={14} />} label="Visión nocturna" value={pole.night_vision_active ? 'Activa' : 'Inactiva'} />
            <InfoRow icon={<Thermometer size={14} />} label="Visión térmica" value={pole.thermal_active ? 'Activa' : 'Inactiva'} />
            <InfoRow icon={<Gauge size={14} />} label="Riesgo poste" value={pole.risk_score ?? '—'} />
          </>
        )}
      </section>
    </div>
  );
}

export default AlertRelatedInfo;
