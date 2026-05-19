import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Circle, Polyline, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [22.7353, -98.9732];
const DEFAULT_ZOOM = 16;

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

const riskLabel = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
  critico: 'Crítico'
};

const riskTone = {
  bajo: 'ok',
  medio: 'warn',
  alto: 'warn',
  critico: 'critical'
};

const heatLevelColor = {
  bajo: '#22c55e',
  medio: '#facc15',
  alto: '#f97316',
  critico: '#ef4444'
};

function getMarkerStyle(pole) {
  if (pole.communication === 'offline' || pole.status === 'offline') {
    return { color: '#94a3b8', fill: '#94a3b8' };
  }
  if (pole.status === 'failure' || pole.status === 'alert') {
    return { color: '#ef4444', fill: '#ef4444' };
  }
  if (pole.status === 'low_light') {
    return { color: '#facc15', fill: '#facc15' };
  }
  if (pole.type === 'smart') {
    return { color: '#60a5fa', fill: '#60a5fa' };
  }
  return { color: '#22c55e', fill: '#22c55e' };
}

function getZoneCenter(poles) {
  if (!poles.length) return null;
  const lat = poles.reduce((acc, p) => acc + p.latitude, 0) / poles.length;
  const lng = poles.reduce((acc, p) => acc + p.longitude, 0) / poles.length;
  return [lat, lng];
}

function getZoneCenterFromName(zoneName, allPoles) {
  const poles = allPoles.filter((p) => p.zoneName === zoneName);
  return getZoneCenter(poles) || DEFAULT_CENTER;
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
            <div className="pole-tooltip-row"><span>Visión térmica</span><strong>{pole.devices?.thermalVision ? 'Activa' : 'Inactiva'}</strong></div>
          </>
        ) : (
          <>
            <div className="pole-tooltip-row"><span>Movimiento</span><strong>{pole.devices?.pir ? 'Sensor activo' : 'Sensor inactivo'}</strong></div>
            <div className="pole-tooltip-row"><span>Botón de ayuda</span><strong>{pole.devices?.helpButton ? 'Disponible' : 'No disponible'}</strong></div>
          </>
        )}
        <div className="pole-tooltip-row">
          <span>Riesgo</span>
          <span className={`pole-tooltip-chip pole-tooltip-chip-${risk.tone}`}>{risk.label}</span>
        </div>
        <div className="pole-tooltip-row"><span>Último evento</span><strong>{pole.lastEvent}</strong></div>
        <div className="pole-tooltip-row"><span>Última conexión</span><strong>{pole.lastConnection}</strong></div>
      </div>
      <p className="pole-tooltip-hint">Clic para ver detalle completo</p>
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
  if (top + 320 > vh) top = Math.max(8, hover.y - 320 - 16);

  return (
    <div className="pole-floating-tooltip" style={{ left, top, width: W }}>
      {hover.kind === 'pole' ? (
        <PoleTooltipCard pole={hover.pole} />
      ) : (
        <>
          <div className="pole-tooltip-head">
            <span className="pole-tooltip-id">{hover.zone.name}</span>
            <span className={`pole-tooltip-chip pole-tooltip-chip-${hover.zone.monitored ? 'ok' : 'neutral'}`}>
              {hover.zone.monitored ? 'Monitoreada' : 'Sin monitoreo'}
            </span>
          </div>
          <p className="pole-tooltip-type">
            {hover.zone.monitored ? 'Zona con cobertura activa' : 'Zona sin cobertura del sistema'}
          </p>
          <div className="pole-tooltip-rows">
            <div className="pole-tooltip-row"><span>Nivel de riesgo</span><strong>{riskLabel[hover.zone.risk] || hover.zone.risk}</strong></div>
            <div className="pole-tooltip-row"><span>Nivel térmico</span><strong>{hover.zone.heatLevel}</strong></div>
          </div>
        </>
      )}
    </div>
  );
}

function MapClickCatcher({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active && onPick) onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    }
  });
  return null;
}

function FlyToPole({ pole }) {
  const map = useMap();
  useEffect(() => {
    if (pole && map) {
      map.flyTo([pole.latitude, pole.longitude], Math.max(map.getZoom(), 18), { duration: 0.6 });
    }
  }, [pole, map]);
  return null;
}

function FitBoundsToRoute({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords && coords.length > 1 && map) {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 18, animate: true, duration: 0.6 });
    }
  }, [coords, map]);
  return null;
}

// Pin SVG en DivIcon para marcar inicio/fin
function makePinIcon(color, label) {
  return L.divIcon({
    className: 'route-pin-icon',
    iconSize: [28, 36],
    iconAnchor: [14, 34],
    html: `
      <svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="glow-${label}" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <path d="M14 0 C6 0 0 6 0 14 C0 22 14 36 14 36 C14 36 28 22 28 14 C28 6 22 0 14 0 Z"
              fill="${color}" stroke="#fff" stroke-width="2" filter="url(#glow-${label})"/>
        <circle cx="14" cy="14" r="5" fill="#fff"/>
      </svg>
    `
  });
}

function useOsrmRoute(waypoints) {
  const [data, setData] = useState(null);
  const cacheRef = useRef(new Map());

  useEffect(() => {
    if (!waypoints || waypoints.length < 2) {
      setData(null);
      return;
    }
    const key = waypoints.map((c) => `${c[0].toFixed(5)},${c[1].toFixed(5)}`).join('|');
    if (cacheRef.current.has(key)) {
      setData(cacheRef.current.get(key));
      return;
    }
    const coordStr = waypoints.map((c) => `${c[1]},${c[0]}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/foot/${coordStr}?overview=full&geometries=geojson&steps=false`;

    let cancelled = false;
    setData({ loading: true });
    fetch(url)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        if (res.routes?.[0]) {
          const route = res.routes[0];
          const geometry = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          const payload = {
            geometry,
            distance: route.distance,
            duration: route.duration,
            loading: false
          };
          cacheRef.current.set(key, payload);
          setData(payload);
        } else {
          setData({ geometry: null, loading: false, error: true });
        }
      })
      .catch(() => {
        if (!cancelled) setData({ geometry: null, loading: false, error: true });
      });

    return () => { cancelled = true; };
  }, [waypoints]);

  return data;
}

function LeafletMapView({
  poles,
  zones,
  safeRouteNodes,
  routeSelectActive,
  routeEndpoints,
  onMapPick,
  showHeatMap,
  showMonitored,
  showUnmonitored,
  selectedPole,
  highlightPoleId,
  onSelectPole,
  onSelectZone
}) {
  const [hover, setHover] = useState(null);

  const handleHoverPole = useCallback((pole) => (e) => {
    const evt = e.originalEvent;
    setHover({ kind: 'pole', pole, x: evt.clientX, y: evt.clientY });
  }, []);

  const handleHoverZone = useCallback((zone) => (e) => {
    const evt = e.originalEvent;
    setHover({ kind: 'zone', zone, x: evt.clientX, y: evt.clientY });
  }, []);

  const handleMove = useCallback((e) => {
    const evt = e.originalEvent;
    setHover((prev) => (prev ? { ...prev, x: evt.clientX, y: evt.clientY } : prev));
  }, []);

  const handleLeave = useCallback(() => setHover(null), []);

  // Trayecto del módulo Trayecto Seguro (nodos calculados o sesión activa)
  const safeRouteList = useMemo(
    () => (Array.isArray(safeRouteNodes) ? safeRouteNodes : []),
    [safeRouteNodes]
  );
  const safeWaypoints = useMemo(() => {
    if (safeRouteList.length < 2) return null;
    return safeRouteList.map((n) => [n.latitude, n.longitude]);
  }, [safeRouteList]);
  const safeOsrm = useOsrmRoute(safeWaypoints);
  const safeGeometry = safeOsrm?.geometry || safeWaypoints;
  const safeRouteColor = '#60a5fa';

  const safePoleColor = (code) => {
    if (code === 'failure' || code === 'alert') return '#ef4444';
    if (code === 'low_light') return '#facc15';
    if (code === 'offline' || code === 'disabled') return '#94a3b8';
    return '#34d399';
  };

  const focusedPole = useMemo(() => {
    if (highlightPoleId) return poles.find((p) => p.id === highlightPoleId);
    return selectedPole;
  }, [highlightPoleId, selectedPole, poles]);

  return (
    <div className={`leaflet-map-wrap leaflet-map-full ${routeSelectActive ? 'leaflet-route-picking' : ''}`}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        zoomControl
        style={{ height: '100%', width: '100%', minHeight: '520px' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        <MapClickCatcher active={routeSelectActive} onPick={onMapPick} />

        {/* Origen / destino seleccionados (antes de calcular) */}
        {routeEndpoints?.origin && (
          <Marker
            position={[routeEndpoints.origin.latitude, routeEndpoints.origin.longitude]}
            icon={makePinIcon('#34d399', 'pickorigin')}
          />
        )}
        {routeEndpoints?.destination && (
          <Marker
            position={[routeEndpoints.destination.latitude, routeEndpoints.destination.longitude]}
            icon={makePinIcon('#60a5fa', 'pickdest')}
          />
        )}

        {/* Zonas */}
        {zones.map((zone) => {
          const visible = zone.monitored ? showMonitored : showUnmonitored;
          if (!visible) return null;
          const center = getZoneCenterFromName(zone.name, poles);
          const radius = 70;
          const color = zone.monitored ? '#60a5fa' : '#94a3b8';
          return (
            <Circle
              key={zone.id}
              center={center}
              radius={radius}
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: zone.monitored ? 0.06 : 0.10,
                weight: 1.5,
                dashArray: zone.monitored ? null : '4 5'
              }}
              eventHandlers={{
                mouseover: handleHoverZone(zone),
                mousemove: handleMove,
                mouseout: handleLeave,
                click: () => onSelectZone?.(zone)
              }}
            />
          );
        })}

        {/* Heat map */}
        {showHeatMap && zones.map((zone) => {
          const center = getZoneCenterFromName(zone.name, poles);
          return (
            <Circle
              key={`heat-${zone.id}`}
              center={center}
              radius={90}
              pathOptions={{
                color: heatLevelColor[zone.heatLevel] || '#94a3b8',
                fillColor: heatLevelColor[zone.heatLevel] || '#94a3b8',
                fillOpacity: 0.18,
                weight: 0
              }}
            />
          );
        })}

        {/* Trayecto Seguro (módulo Trayectos sobre el mapa real) */}
        {safeGeometry && safeGeometry.length > 1 && (
          <>
            <Polyline
              positions={safeGeometry}
              pathOptions={{ color: safeRouteColor, weight: 18, opacity: 0.12, lineCap: 'round', lineJoin: 'round' }}
            />
            <Polyline
              positions={safeGeometry}
              pathOptions={{ color: '#0b1020', weight: 9, opacity: 0.7, lineCap: 'round', lineJoin: 'round' }}
            />
            <Polyline
              positions={safeGeometry}
              pathOptions={{ color: safeRouteColor, weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
            />
            <Polyline
              positions={safeGeometry}
              className="safe-route-march"
              pathOptions={{ color: '#ffffff', weight: 2.5, opacity: 0.7, lineCap: 'butt', dashArray: '2 14' }}
            />
            <Marker position={safeGeometry[0]} icon={makePinIcon('#34d399', 'safestart')} />
            <Marker position={safeGeometry[safeGeometry.length - 1]} icon={makePinIcon('#60a5fa', 'safeend')} />
            <FitBoundsToRoute coords={safeGeometry} />
          </>
        )}

        {/* Postes por los que pasa el trayecto calculado */}
        {safeRouteList.map((n, idx) => (
          <CircleMarker
            key={`safe-node-${n.route_node_id ?? idx}`}
            center={[n.latitude, n.longitude]}
            radius={8}
            pathOptions={{
              color: '#ffffff',
              fillColor: safePoleColor(n.pole_status_code),
              fillOpacity: 1,
              weight: 2
            }}
            eventHandlers={{
              mouseover: (e) => {
                const evt = e.originalEvent;
                setHover({
                  kind: 'pole',
                  pole: {
                    id: n.pole_code || n.node_name,
                    zoneName: n.zone_name || 'Sin zona',
                    status: n.pole_status_code || 'active',
                    riskLevel: n.is_monitored ? 'bajo' : 'alto',
                    type: 'basic',
                    lightIntensity: 0,
                    devices: {},
                    lastEvent: n.is_monitored ? 'En ruta segura' : 'Tramo sin cobertura',
                    lastConnection: 'Trayecto calculado'
                  },
                  x: evt.clientX,
                  y: evt.clientY
                });
              },
              mousemove: handleMove,
              mouseout: handleLeave
            }}
          />
        ))}

        {/* Postes */}
        {poles.map((pole) => {
          const style = getMarkerStyle(pole);
          const isSelected = selectedPole?.id === pole.id;
          const isHighlighted = highlightPoleId === pole.id;
          const baseRadius = pole.type === 'smart' ? 9 : 7;
          const radius = isSelected || isHighlighted ? baseRadius + 4 : baseRadius;
          return (
            <CircleMarker
              key={pole.id}
              center={[pole.latitude, pole.longitude]}
              radius={radius}
              pathOptions={{
                color: isSelected || isHighlighted ? '#ffffff' : style.color,
                fillColor: style.fill,
                fillOpacity: 0.92,
                weight: isSelected || isHighlighted ? 3 : 2
              }}
              eventHandlers={{
                mouseover: handleHoverPole(pole),
                mousemove: handleMove,
                mouseout: handleLeave,
                click: () => {
                  if (routeSelectActive && onMapPick) {
                    onMapPick({ lat: pole.latitude, lng: pole.longitude });
                  } else {
                    onSelectPole?.(pole);
                  }
                }
              }}
            />
          );
        })}

        {focusedPole && <FlyToPole pole={focusedPole} />}
      </MapContainer>

      {hover && <FloatingPoleTooltip hover={hover} />}
    </div>
  );
}

export default LeafletMapView;
