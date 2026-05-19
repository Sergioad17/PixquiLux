import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [22.7353, -98.9732];

const statusLabel = {
  active: 'Activo',
  low_light: 'Baja iluminación',
  failure: 'Falla',
  alert: 'Alerta',
  offline: 'Sin conexión'
};

const statusTone = {
  active: 'ok',
  low_light: 'warn',
  failure: 'critical',
  alert: 'critical',
  offline: 'neutral'
};

const riskLabel = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', critico: 'Crítico' };
const riskTone = { bajo: 'ok', medio: 'warn', alto: 'warn', critico: 'critical' };

function getMarkerStyle(pole) {
  if (pole.communication === 'offline' || pole.status === 'offline') return { color: '#94a3b8', fill: '#94a3b8' };
  if (pole.status === 'failure' || pole.status === 'alert') return { color: '#ef4444', fill: '#ef4444' };
  if (pole.status === 'low_light') return { color: '#facc15', fill: '#facc15' };
  if (pole.type === 'smart') return { color: '#60a5fa', fill: '#60a5fa' };
  return { color: '#22c55e', fill: '#22c55e' };
}

function PoleTooltipCard({ pole }) {
  const status = { label: statusLabel[pole.status] || pole.status, tone: statusTone[pole.status] || 'neutral' };
  const risk = { label: riskLabel[pole.riskLevel] || pole.riskLevel, tone: riskTone[pole.riskLevel] || 'neutral' };
  const isSmart = pole.type === 'smart';
  const offline = pole.communication === 'offline' || pole.status === 'offline';

  return (
    <>
      <div className="pole-tooltip-head">
        <span className="pole-tooltip-id">{pole.id}</span>
        <span className={`pole-tooltip-chip pole-tooltip-chip-${offline ? 'neutral' : status.tone}`}>
          {offline ? 'Sin conexión' : status.label}
        </span>
      </div>
      <p className="pole-tooltip-type">
        {isSmart ? 'Poste inteligente con cámara' : 'Poste básico de monitoreo'}
      </p>
      <div className="pole-tooltip-rows">
        <div className="pole-tooltip-row"><span>Zona</span><strong>{pole.zoneName}</strong></div>
        <div className="pole-tooltip-row">
          <span>Luz</span>
          <strong>{pole.lightIntensity}%{pole.lightIntensity > 0 && pole.lightIntensity <= 40 && pole.status === 'active' ? ' modo ahorro' : ''}</strong>
        </div>
        {isSmart ? (
          <>
            <div className="pole-tooltip-row"><span>Cámara</span><strong>{pole.devices?.camera ? 'Activa' : 'Inactiva'}</strong></div>
            <div className="pole-tooltip-row"><span>Visión nocturna</span><strong>{pole.devices?.nightVision ? 'Activa' : 'Inactiva'}</strong></div>
          </>
        ) : (
          <>
            <div className="pole-tooltip-row"><span>Movimiento</span><strong>{pole.devices?.pir ? 'Sensor activo' : 'Sensor inactivo'}</strong></div>
            <div className="pole-tooltip-row"><span>Botón de ayuda</span><strong>{pole.devices?.helpButton ? 'Disponible' : 'No'}</strong></div>
          </>
        )}
        <div className="pole-tooltip-row">
          <span>Riesgo</span>
          <span className={`pole-tooltip-chip pole-tooltip-chip-${risk.tone}`}>{risk.label}</span>
        </div>
        <div className="pole-tooltip-row"><span>Último evento</span><strong>{pole.lastEvent}</strong></div>
        <div className="pole-tooltip-row"><span>Última conexión</span><strong>{pole.lastConnection}</strong></div>
      </div>
      <p className="pole-tooltip-hint">Clic para ver detalle</p>
    </>
  );
}

function FloatingPoleTooltip({ hover }) {
  const W = 290;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  let left = hover.x + 16;
  let top = hover.y + 16;
  if (left + W + 8 > vw) left = hover.x - W - 16;
  if (top + 300 > vh) top = Math.max(8, hover.y - 300 - 16);
  return (
    <div className="pole-floating-tooltip" style={{ left, top, width: W }}>
      <PoleTooltipCard pole={hover.pole} />
    </div>
  );
}

function MiniPoleMap({ poles, zones }) {
  const [hover, setHover] = useState(null);

  const handleEnter = useCallback((pole) => (e) => {
    const evt = e.originalEvent;
    setHover({ pole, x: evt.clientX, y: evt.clientY });
  }, []);

  const handleMove = useCallback((e) => {
    const evt = e.originalEvent;
    setHover((prev) => (prev ? { ...prev, x: evt.clientX, y: evt.clientY } : prev));
  }, []);

  const handleLeave = useCallback(() => setHover(null), []);

  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Vista rápida del mapa</h3>
        <Link to="/mapa-alumbrado" className="text-link">Ver mapa completo</Link>
      </div>

      <div className="leaflet-map-wrap">
        <MapContainer center={DEFAULT_CENTER} zoom={17} scrollWheelZoom={false} style={{ height: '380px', width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          {poles.map((pole) => {
            const style = getMarkerStyle(pole);
            return (
              <CircleMarker
                key={pole.id}
                center={[pole.latitude, pole.longitude]}
                radius={pole.type === 'smart' ? 9 : 7}
                pathOptions={{ color: style.color, fillColor: style.fill, fillOpacity: 0.92, weight: 2 }}
                eventHandlers={{
                  mouseover: handleEnter(pole),
                  mousemove: handleMove,
                  mouseout: handleLeave
                }}
              />
            );
          })}
        </MapContainer>
      </div>

      {hover && <FloatingPoleTooltip hover={hover} />}

      <p className="map-legend">
        <span><span className="pole-tooltip-dot" style={{ background: '#22c55e' }} />Activo</span>
        <span><span className="pole-tooltip-dot" style={{ background: '#facc15' }} />Baja iluminación</span>
        <span><span className="pole-tooltip-dot" style={{ background: '#ef4444' }} />Falla / Alerta</span>
        <span><span className="pole-tooltip-dot" style={{ background: '#60a5fa' }} />Inteligente</span>
        <span><span className="pole-tooltip-dot" style={{ background: '#94a3b8' }} />Sin monitoreo</span>
      </p>
    </section>
  );
}

export default MiniPoleMap;
