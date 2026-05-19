import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Sparkles, AlertTriangle, UserCheck, MapPin, Crosshair, RotateCcw } from 'lucide-react';
import { getSessionEmail } from '../../utils/auth';

const PREFERENCES = [
  { code: 'safest',    label: 'Más segura' },
  { code: 'balanced',  label: 'Balanceada' },
  { code: 'shortest',  label: 'Más corta' }
];

// Radio de cobertura: si el clic queda más lejos que esto de cualquier
// poste, se considera fuera de cobertura (no se inventan postes ni rutas).
const COVERAGE_M = 150;

function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Devuelve { node, distance } del poste más cercano (excluyendo opcionalmente uno).
function nearestNode(nodes, lat, lng, excludeId = null) {
  let best = null;
  let bestD = Infinity;
  for (const n of nodes) {
    if (excludeId != null && n.route_node_id === excludeId) continue;
    const d = haversineM(lat, lng, Number(n.latitude), Number(n.longitude));
    if (d < bestD) { bestD = d; best = n; }
  }
  return best ? { node: best, distance: bestD } : null;
}

function RoutePlannerForm({
  catalogs,
  busy,
  onCalculate,
  mapPick,
  onSelectActiveChange,
  onEndpointsChange
}) {
  const nodes = catalogs?.nodes || [];
  const contacts = catalogs?.trusted_contacts || [];

  const detectedUser = useMemo(() => {
    const users = catalogs?.users || [];
    if (!users.length) return null;
    const sessionEmail = getSessionEmail();
    if (sessionEmail) {
      const match = users.find(
        (u) => String(u.email || '').trim().toLowerCase() === sessionEmail
      );
      if (match) return match;
    }
    return users[0];
  }, [catalogs?.users]);

  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [picking, setPicking] = useState('destination'); // 'origin' | 'destination' | null
  const [geoMsg, setGeoMsg] = useState('Detectando tu ubicación…');
  const [error, setError] = useState('');
  const [opts, setOpts] = useState({
    preference: 'safest',
    avoid_unmonitored: true,
    only_active_poles: false,
    notify_trusted_contact: true,
    trusted_contact_id: contacts[0]?.trusted_contact_id || ''
  });
  const lastPickTs = useRef(0);

  // Auto-detección de ubicación → marca el punto exacto del usuario;
  // el nodo más cercano solo se usa internamente para Dijkstra.
  useEffect(() => {
    if (!nodes.length || origin) return;
    if (!('geolocation' in navigator)) {
      setGeoMsg('Ubicación no disponible · haz clic en el mapa para fijar tu origen.');
      setPicking('origin');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const hit = nearestNode(
          nodes, pos.coords.latitude, pos.coords.longitude,
          destination?.node?.route_node_id ?? null
        );
        if (hit && hit.distance <= COVERAGE_M) {
          setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, node: hit.node });
          setGeoMsg('Ubicación detectada automáticamente.');
        } else {
          setGeoMsg('Estás fuera de la cobertura de postes · haz clic en el mapa cerca de un poste para fijar tu origen.');
          setPicking('origin');
        }
      },
      () => {
        setGeoMsg('No se pudo acceder a tu ubicación · haz clic en el mapa para fijar tu origen.');
        setPicking('origin');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length]);

  useEffect(() => {
    setOpts((p) => ({
      ...p,
      trusted_contact_id: p.trusted_contact_id || contacts[0]?.trusted_contact_id || ''
    }));
  }, [catalogs?.trusted_contacts]);

  // El mapa captura clics solo mientras se está definiendo un punto
  useEffect(() => {
    onSelectActiveChange?.(picking !== null);
  }, [picking, onSelectActiveChange]);

  // Reporta los pines al mapa EXACTAMENTE donde el usuario marcó (no el poste)
  useEffect(() => {
    onEndpointsChange?.({
      origin: origin ? { latitude: origin.lat, longitude: origin.lng } : null,
      destination: destination ? { latitude: destination.lat, longitude: destination.lng } : null
    });
  }, [origin, destination, onEndpointsChange]);

  // Procesa un clic en el mapa → punto exacto + poste cercano DISTINTO para Dijkstra
  useEffect(() => {
    if (!mapPick || mapPick.ts === lastPickTs.current) return;
    lastPickTs.current = mapPick.ts;
    if (!nodes.length) return;
    if (picking === 'origin') {
      const hit = nearestNode(nodes, mapPick.lat, mapPick.lng, destination?.node?.route_node_id ?? null);
      if (!hit) return;
      if (hit.distance > COVERAGE_M) {
        setError(`Ese punto está a ${Math.round(hit.distance)} m del poste más cercano y queda fuera de la cobertura. Marca un punto cercano a un poste.`);
        return;
      }
      setError('');
      setOrigin({ lat: mapPick.lat, lng: mapPick.lng, node: hit.node });
      setPicking(destination ? null : 'destination');
    } else if (picking === 'destination') {
      const hit = nearestNode(nodes, mapPick.lat, mapPick.lng, origin?.node?.route_node_id ?? null);
      if (!hit) return;
      if (hit.distance > COVERAGE_M) {
        setError(`Ese destino está a ${Math.round(hit.distance)} m del poste más cercano y queda fuera de la cobertura. Marca un punto cercano a un poste.`);
        return;
      }
      setError('');
      setDestination({ lat: mapPick.lat, lng: mapPick.lng, node: hit.node });
      setPicking(null);
    }
  }, [mapPick, nodes, picking, origin, destination]);

  const update = (k, v) => setOpts((p) => ({ ...p, [k]: v }));

  const handleReset = () => {
    setDestination(null);
    setPicking('destination');
    setError('');
  };

  const handlePickOrigin = () => {
    setOrigin(null);
    setPicking('origin');
    setError('');
  };

  const handleCalculate = async () => {
    setError('');
    if (!origin || !destination) {
      setError('Selecciona origen y destino en el mapa.'); return;
    }
    if (origin.node.route_node_id === destination.node.route_node_id) {
      setError('El origen y el destino son el mismo poste. Elige puntos más separados.'); return;
    }
    try {
      await onCalculate({
        organization_id: Number(origin.node.organization_id || catalogs?.organizations?.[0]?.organization_id),
        user_id: detectedUser?.user_id ?? null,
        origin_node_id: Number(origin.node.route_node_id),
        destination_node_id: Number(destination.node.route_node_id),
        preference: opts.preference,
        avoid_unmonitored: opts.avoid_unmonitored,
        only_active_poles: opts.only_active_poles,
        notify_trusted_contact: opts.notify_trusted_contact,
        trusted_contact_id: opts.trusted_contact_id ? Number(opts.trusted_contact_id) : null
      });
    } catch (err) {
      setError(err.message || 'No se pudo calcular la ruta.');
    }
  };

  return (
    <div className="dashboard-card route-planner">
      <header className="route-planner-head">
        <div>
          <h3>Planificar trayecto</h3>
          <p className="pole-soft">
            Tu ubicación se detecta automáticamente. Haz clic en el mapa para elegir a dónde quieres llegar.
          </p>
        </div>
        <Compass size={20} />
      </header>

      {error && (
        <div className="pole-form-errors">
          <p><AlertTriangle size={12} /> {error}</p>
        </div>
      )}

      <div className="route-pick-status">
        <div className={`route-pick-chip ${picking === 'origin' ? 'is-picking' : origin ? 'is-set' : ''}`}>
          <MapPin size={14} />
          <div>
            <small>Origen (tu ubicación)</small>
            <strong>
              {origin
                ? `Punto marcado · poste ${origin.node.node_name}`
                : (picking === 'origin' ? 'Haz clic en el mapa…' : geoMsg)}
            </strong>
          </div>
        </div>
        <div className={`route-pick-chip ${picking === 'destination' ? 'is-picking' : destination ? 'is-set' : ''}`}>
          <Crosshair size={14} />
          <div>
            <small>Destino</small>
            <strong>
              {destination
                ? `Punto marcado · poste ${destination.node.node_name}`
                : 'Haz clic en el mapa para elegirlo'}
            </strong>
          </div>
        </div>
      </div>

      <div className="route-pick-actions">
        <button type="button" className="map-action-chip" onClick={handlePickOrigin}>
          <MapPin size={14} /> Cambiar origen en mapa
        </button>
        <button type="button" className="map-action-chip map-action-chip-ghost" onClick={handleReset}>
          <RotateCcw size={14} /> Reiniciar destino
        </button>
      </div>

      <div className="route-planner-grid">
        <label className="pole-form-field">
          <span>Preferencia</span>
          <select value={opts.preference} onChange={(e) => update('preference', e.target.value)}>
            {PREFERENCES.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
          </select>
        </label>

        <div className="pole-form-field">
          <span>Usuario</span>
          <div className="route-detected-user" title="Detectado automáticamente por la sesión">
            <UserCheck size={14} />
            <span>{detectedUser?.full_name || 'Operador del sistema'}</span>
          </div>
        </div>
      </div>

      <div className="route-planner-options">
        <label className="route-planner-toggle">
          <input
            type="checkbox"
            checked={opts.avoid_unmonitored}
            onChange={(e) => update('avoid_unmonitored', e.target.checked)}
          />
          <span>Evitar zonas no monitoreadas</span>
        </label>
        <label className="route-planner-toggle">
          <input
            type="checkbox"
            checked={opts.only_active_poles}
            onChange={(e) => update('only_active_poles', e.target.checked)}
          />
          <span>Usar solo postes activos</span>
        </label>
        <label className="route-planner-toggle">
          <input
            type="checkbox"
            checked={opts.notify_trusted_contact}
            onChange={(e) => update('notify_trusted_contact', e.target.checked)}
          />
          <span>Activar contacto de confianza</span>
        </label>
      </div>

      {opts.notify_trusted_contact && contacts.length > 0 && (
        <label className="pole-form-field">
          <span>Contacto de confianza</span>
          <select value={opts.trusted_contact_id} onChange={(e) => update('trusted_contact_id', e.target.value)}>
            {contacts.map((c) => (
              <option key={c.trusted_contact_id} value={c.trusted_contact_id}>
                {c.contact_name} {c.relationship ? `· ${c.relationship}` : ''}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="modal-actions">
        <button
          type="button"
          className="primary-btn"
          disabled={busy || !origin || !destination}
          onClick={handleCalculate}
        >
          <Sparkles size={14} /> {busy ? 'Calculando…' : 'Calcular ruta segura'}
        </button>
      </div>
    </div>
  );
}

export default RoutePlannerForm;
