import { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass, AlertTriangle } from 'lucide-react';
import { routesApi } from '../../services/routesApi';
import RoutePlannerForm from './RoutePlannerForm';
import RouteSummaryCard from './RouteSummaryCard';
import RouteWarnings from './RouteWarnings';
import ActiveRoutePanel from './ActiveRoutePanel';
import TrustedContactRouteCard from './TrustedContactRouteCard';
import RouteCheckInModal from './RouteCheckInModal';
import RouteDeviationModal from './RouteDeviationModal';
import RouteEmergencyModal from './RouteEmergencyModal';
import RouteFinishModal from './RouteFinishModal';
import RouteCancelModal from './RouteCancelModal';
import AddTrustedContactModal from './AddTrustedContactModal';
import '../../styles/Routes.css';

const EMPTY_CATALOGS = {
  organizations: [], nodes: [], statuses: [], users: [], trusted_contacts: []
};

function SafeRoutePanel({ onPathChange, onSelectActiveChange, onEndpointsChange, mapPick }) {
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const [error, setError] = useState('');

  const [planRequest, setPlanRequest] = useState(null);
  const [planResult, setPlanResult] = useState(null);
  const [calculatingRoute, setCalculatingRoute] = useState(false);
  const [activeSession, setActiveSession] = useState(null);

  const [checkInModal, setCheckInModal] = useState(null);
  const [deviationModal, setDeviationModal] = useState(null);
  const [emergencyModal, setEmergencyModal] = useState(false);
  const [finishModal, setFinishModal] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);
  const [addContactModal, setAddContactModal] = useState(false);

  const loadCatalogs = useCallback(async () => {
    setError('');
    try {
      const c = await routesApi.getCatalogs();
      setCatalogs({ ...EMPTY_CATALOGS, ...c });
    } catch (e) {
      setError(e.message || 'No se pudieron cargar los datos del módulo.');
    }
  }, []);

  useEffect(() => { loadCatalogs(); }, [loadCatalogs]);

  const trustedContact = useMemo(() => {
    const list = catalogs.trusted_contacts || [];
    return list.length ? list[0] : null;
  }, [catalogs.trusted_contacts]);

  // Emite los nodos/postes de la ruta al mapa real (LeafletMapView):
  // se dibuja la línea y se marcan los postes por los que pasa el trayecto.
  useEffect(() => {
    if (!onPathChange) return;
    let raw = [];
    if (activeSession) {
      raw = (activeSession.steps || []).map((s) => ({
        route_node_id: s.route_node_id,
        node_name: s.node_name,
        pole_code: s.pole_code,
        pole_status_code: s.pole_status_code,
        is_monitored: s.is_monitored,
        zone_name: s.zone_name,
        latitude: Number(s.latitude),
        longitude: Number(s.longitude)
      }));
    } else if (planResult) {
      raw = (planResult.path_nodes || []).map((n) => ({
        route_node_id: n.route_node_id,
        node_name: n.node_name,
        pole_code: n.pole_code,
        pole_status_code: n.pole_status_code,
        is_monitored: n.is_monitored,
        zone_name: n.zone_name,
        latitude: Number(n.latitude),
        longitude: Number(n.longitude)
      }));
    }
    onPathChange(raw.filter((n) => Number.isFinite(n.latitude) && Number.isFinite(n.longitude)));
  }, [planResult, activeSession, onPathChange]);

  // Con ruta calculada o activa: apaga el modo selección y limpia los pines previos.
  useEffect(() => {
    if (planResult || activeSession) {
      onSelectActiveChange?.(false);
      onEndpointsChange?.(null);
    }
  }, [planResult, activeSession, onSelectActiveChange, onEndpointsChange]);

  const handleCalculate = async (payload) => {
    setCalculatingRoute(true);
    setError('');
    try {
      const result = await routesApi.calculateSafeRoute(payload);
      setPlanRequest(payload);
      setPlanResult(result);
    } catch (e) {
      setError(e.message || 'No se pudo calcular la ruta.');
      throw e;
    } finally {
      setCalculatingRoute(false);
    }
  };

  const handleRecalculate = async () => {
    if (!planRequest) return;
    await handleCalculate(planRequest);
  };

  const handleStartSession = async () => {
    if (!planResult || !planRequest) return;
    try {
      const created = await routesApi.startRouteSession({
        organization_id: planRequest.organization_id,
        user_id: planRequest.user_id,
        origin_node_id: planRequest.origin_node_id,
        destination_node_id: planRequest.destination_node_id,
        preference: planRequest.preference,
        path: planResult.path,
        total_distance_m: planResult.total_distance_m,
        total_time_sec: planResult.total_time_sec,
        safety_score: planResult.safety_score
      });
      const session = await routesApi.getRouteSession(created.route_session_id);
      setActiveSession(session);
      setPlanResult(null);
    } catch (e) {
      setError(e.message || 'No se pudo iniciar el trayecto.');
    }
  };

  const refreshSession = async () => {
    if (!activeSession) return;
    try {
      const fresh = await routesApi.getRouteSession(activeSession.route_session_id);
      if (['completed', 'cancelled'].includes(fresh.status_code)) {
        setActiveSession(null);
      } else {
        setActiveSession(fresh);
      }
    } catch (e) {
      setError(e.message || 'No se pudo refrescar el trayecto.');
    }
  };

  const submitCheckIn = async ({ response, note }) => {
    if (!activeSession) return;
    await routesApi.checkInRoute(activeSession.route_session_id, { response, note });
    setCheckInModal(null);
    if (response === 'cancel') setActiveSession(null);
    else await refreshSession();
  };

  const submitEmergency = async ({ reason }) => {
    if (!activeSession) return;
    await routesApi.triggerRouteEmergency(activeSession.route_session_id, { reason });
    setEmergencyModal(false);
    setDeviationModal(null);
    await refreshSession();
  };

  const submitFinish = async ({ note, notify_contact }) => {
    if (!activeSession) return;
    await routesApi.finishRouteSession(activeSession.route_session_id, { note, notify_contact });
    setFinishModal(false);
    setActiveSession(null);
  };

  const submitCancel = async ({ reason, note }) => {
    if (!activeSession) return;
    await routesApi.cancelRouteSession(activeSession.route_session_id, { reason, note });
    setCancelModal(false);
    setActiveSession(null);
  };

  const submitNewContact = async (payload) => {
    await routesApi.createTrustedContact(payload);
    setAddContactModal(false);
    await loadCatalogs();
  };

  const handleSimulate = async (kind) => {
    if (!activeSession) return;
    const steps = activeSession.steps || [];
    if (!steps.length) return;
    const lastReachedIndex = steps.reduce((acc, s, idx) => s.reached_at ? idx : acc, -1);

    try {
      if (kind === 'advance') {
        const nextIndex = Math.min(lastReachedIndex + 1, steps.length - 1);
        const next = steps[nextIndex];
        if (!next) return;
        await routesApi.updateRouteLocation(activeSession.route_session_id, {
          latitude: next.latitude,
          longitude: next.longitude,
          distance_from_route_m: 0,
          is_outside_monitored_area: !next.is_monitored,
          reached_node_id: next.route_node_id
        });
        await refreshSession();
        if (nextIndex >= steps.length - 1) setFinishModal(true);
      } else if (kind === 'deviation') {
        const last = steps[Math.max(0, lastReachedIndex)] || steps[0];
        await routesApi.updateRouteLocation(activeSession.route_session_id, {
          latitude: Number(last.latitude) + 0.0008,
          longitude: Number(last.longitude) + 0.0008,
          distance_from_route_m: 120,
          is_outside_monitored_area: false
        });
        const nearestSafe = steps.find((s) => s.is_monitored) || steps[0];
        setDeviationModal({ distance_from_route_m: 120, is_outside_monitored: false, last_safe: last, nearest_safe: nearestSafe });
      } else if (kind === 'unmonitored') {
        const last = steps[Math.max(0, lastReachedIndex)] || steps[0];
        await routesApi.updateRouteLocation(activeSession.route_session_id, {
          latitude: Number(last.latitude) + 0.0015,
          longitude: Number(last.longitude) + 0.0015,
          distance_from_route_m: 200,
          is_outside_monitored_area: true,
          note: 'Simulación: zona sin cobertura'
        });
        const nearestSafe = steps.find((s) => s.is_monitored) || steps[0];
        setDeviationModal({ distance_from_route_m: 200, is_outside_monitored: true, last_safe: last, nearest_safe: nearestSafe });
        await refreshSession();
      } else if (kind === 'delay') {
        setCheckInModal({ reason: 'delay' });
      } else if (kind === 'nearby_alert') {
        setCheckInModal({ reason: 'nearby_alert' });
      }
    } catch (e) {
      setError(e.message || 'No se pudo ejecutar la simulación.');
    }
  };

  const handleDeviationRecalculate = async () => {
    if (!activeSession) return;
    try {
      const newRoute = await routesApi.recalculateRoute(activeSession.route_session_id, {
        preference: 'safest', avoid_unmonitored: true
      });
      setPlanRequest({
        organization_id: activeSession.organization_id,
        user_id: activeSession.user_id,
        origin_node_id: newRoute.origin_node_id,
        destination_node_id: newRoute.destination_node_id,
        preference: 'safest',
        avoid_unmonitored: true
      });
      setPlanResult(newRoute);
      setDeviationModal(null);
    } catch (e) {
      setError(e.message || 'No se pudo recalcular la ruta.');
    }
  };

  return (
    <section className="safe-route-embedded">
      <div className="route-section-head">
        <h3><Compass size={18} /> Trayecto seguro</h3>
        <p className="pole-soft">
          Calcula la ruta y se traza sobre el mapa. No garantiza seguridad absoluta: es apoyo basado en alumbrado público.
        </p>
      </div>

      {error && (
        <div className="poles-error-banner">
          <AlertTriangle size={14} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}

      <div className="safe-route-grid">
        <div className="safe-route-main">
          {activeSession ? (
            <ActiveRoutePanel
              session={activeSession}
              onCheckInOk={() => submitCheckIn({ response: 'ok', note: null })}
              onNeedHelp={() => setEmergencyModal(true)}
              onFinish={() => setFinishModal(true)}
              onCancel={() => setCancelModal(true)}
              onSimulate={handleSimulate}
            />
          ) : (
            <RoutePlannerForm
              catalogs={catalogs}
              busy={calculatingRoute}
              onCalculate={handleCalculate}
              mapPick={mapPick}
              onSelectActiveChange={onSelectActiveChange}
              onEndpointsChange={onEndpointsChange}
            />
          )}

          {planResult && !activeSession && (
            <>
              <RouteSummaryCard
                result={planResult}
                busy={calculatingRoute}
                onStart={handleStartSession}
                onRecalculate={handleRecalculate}
                onDiscard={() => setPlanResult(null)}
              />
              <RouteWarnings
                warnings={planResult.warnings}
                fullyMonitored={planResult.fully_monitored}
              />
            </>
          )}
        </div>

        <aside className="safe-route-aside">
          <TrustedContactRouteCard
            contact={trustedContact}
            active={!!trustedContact}
            onAdd={() => setAddContactModal(true)}
          />
        </aside>
      </div>

      {checkInModal && (
        <RouteCheckInModal
          session={activeSession}
          reason={checkInModal.reason}
          onClose={() => setCheckInModal(null)}
          onRespond={submitCheckIn}
        />
      )}

      {deviationModal && (
        <RouteDeviationModal
          session={activeSession}
          deviation={deviationModal}
          onClose={() => setDeviationModal(null)}
          onRecalculate={handleDeviationRecalculate}
          onNeedHelp={() => { setDeviationModal(null); setEmergencyModal(true); }}
          onConfirmOk={async () => {
            await submitCheckIn({ response: 'ok', note: 'Confirmado tras salida de ruta' });
            setDeviationModal(null);
          }}
        />
      )}

      {emergencyModal && (
        <RouteEmergencyModal
          session={activeSession}
          onClose={() => setEmergencyModal(false)}
          onConfirm={submitEmergency}
        />
      )}

      {finishModal && (
        <RouteFinishModal
          session={activeSession}
          onClose={() => setFinishModal(false)}
          onConfirm={submitFinish}
        />
      )}

      {cancelModal && (
        <RouteCancelModal
          session={activeSession}
          onClose={() => setCancelModal(false)}
          onConfirm={submitCancel}
        />
      )}

      {addContactModal && (
        <AddTrustedContactModal
          users={catalogs.users || []}
          defaultUserId={catalogs.users?.[0]?.user_id ?? ''}
          onClose={() => setAddContactModal(false)}
          onSubmit={submitNewContact}
        />
      )}
    </section>
  );
}

export default SafeRoutePanel;
