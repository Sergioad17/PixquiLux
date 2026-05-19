import { useState } from 'react';
import {
  X, MapPin, Calendar, Radio, Cctv, Activity, Wifi, WifiOff,
  Sun, Moon, Eye, Thermometer, Zap, Gauge
} from 'lucide-react';
import PoleStatusBadge from './PoleStatusBadge';
import PoleTypeBadge from './PoleTypeBadge';
import PoleQuickActions from './PoleQuickActions';
import PoleDevicesTab from './PoleDevicesTab';
import PoleEventsTab from './PoleEventsTab';
import PoleMaintenanceTab from './PoleMaintenanceTab';
import PoleTelemetryTab from './PoleTelemetryTab';

const TABS = [
  { id: 'summary',      label: 'Resumen' },
  { id: 'devices',      label: 'Dispositivos' },
  { id: 'events',       label: 'Eventos' },
  { id: 'maintenance',  label: 'Mantenimiento' },
  { id: 'telemetry',    label: 'Telemetría' },
  { id: 'traceability', label: 'Trazabilidad' }
];

const ACTION_LABELS = {
  pole_registered: 'Poste registrado',
  pole_updated: 'Poste editado',
  pole_disabled: 'Poste dado de baja',
  status_changed: 'Estado cambiado',
  intensity_changed: 'Intensidad cambiada'
};

function actionLabel(a) {
  if (ACTION_LABELS[a]) return ACTION_LABELS[a];
  if (a?.startsWith('sim_')) return `Simulación: ${a.replace('sim_', '').replaceAll('_', ' ')}`;
  return a;
}

function PoleDetailPanel({ pole, onClose, onSimulate, onCreateMaintenance }) {
  const [tab, setTab] = useState('summary');
  const [pendingAction, setPendingAction] = useState('');
  const [actionError, setActionError] = useState('');

  if (!pole) return null;

  const lastEvent = pole.events?.[0];

  return (
    <div className="modal-backdrop pole-detail-backdrop">
      <aside className="pole-detail-panel">
        <header className="pole-detail-head">
          <div>
            <div className="pole-detail-title-row">
              <h3>{pole.pole_code}</h3>
              <PoleTypeBadge poleType={pole.pole_type} modelName={pole.model_name} compact />
              <PoleStatusBadge statusCode={pole.status_code} statusName={pole.status_name} />
              {pole.is_gateway && <span className="pole-badge pole-badge-info">Gateway</span>}
              {pole.deleted_at && <span className="pole-badge pole-badge-neutral">Deshabilitado</span>}
            </div>
            <p className="pole-detail-subtitle">{pole.public_label || 'Sin etiqueta pública'}</p>
          </div>
          <button type="button" className="pole-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <nav className="pole-detail-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`pole-detail-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="pole-detail-body">
          {tab === 'summary' && (
            <div className="pole-detail-grid">
              <section className="pole-detail-card">
                <h4>Información general</h4>
                <InfoRow icon={<MapPin size={14} />} label="Zona" value={pole.zone_name || '—'} />
                <InfoRow icon={<Activity size={14} />} label="Tipo" value={pole.model_name} />
                <InfoRow icon={<MapPin size={14} />} label="Coordenadas" value={`${pole.latitude}, ${pole.longitude}`} mono />
                <InfoRow icon={<Calendar size={14} />} label="Instalación" value={pole.installation_date || '—'} />
                <InfoRow icon={<Radio size={14} />} label="Mesh" value={pole.mesh_address || '—'} mono />
                <InfoRow
                  icon={pole.gateway_pole ? <Cctv size={14} /> : <Radio size={14} />}
                  label="Gateway asociado"
                  value={pole.gateway_pole ? `${pole.gateway_pole.pole_code} — ${pole.gateway_pole.public_label || ''}` : (pole.is_gateway ? 'Este poste es gateway' : '—')}
                />
                <InfoRow icon={<Activity size={14} />} label="Origen" value={pole.is_simulated ? 'Simulado' : 'Real'} />
              </section>

              <section className="pole-detail-card">
                <h4>Estado actual</h4>
                <InfoRow icon={<Sun size={14} />} label="Intensidad" value={`${pole.light_intensity_percent}%`} />
                <InfoRow icon={<Moon size={14} />} label="Modo nocturno" value={pole.is_night_mode ? 'Activo' : 'Inactivo'} />
                <InfoRow icon={<Activity size={14} />} label="Movimiento" value={pole.motion_detected ? 'Detectado' : 'Sin movimiento'} />
                <InfoRow icon={<Zap size={14} />} label="Consumo" value={`${Number(pole.power_watts || 0).toFixed(1)} W`} />
                <InfoRow icon={pole.communication_online ? <Wifi size={14} /> : <WifiOff size={14} />}
                         label="Comunicación" value={pole.communication_online ? 'En línea' : 'Sin conexión'} />
                <InfoRow icon={<Gauge size={14} />} label="Riesgo" value={`${pole.risk_score} (${pole.risk_label})`} />
                <InfoRow icon={<Eye size={14} />} label="Visión nocturna" value={pole.night_vision_active ? 'Activa' : 'Inactiva'} />
                <InfoRow icon={<Thermometer size={14} />} label="Visión térmica" value={pole.thermal_active ? 'Activa' : 'Inactiva'} />
                {lastEvent && (
                  <InfoRow icon={<Activity size={14} />} label="Último evento" value={lastEvent.title} />
                )}
              </section>

              <section className="pole-detail-card pole-detail-card-actions">
                <h4>Acciones rápidas</h4>
                {actionError && (
                  <div className="poles-error-banner" style={{ marginBottom: 8 }}>
                    <span>{actionError}</span>
                    <button type="button" onClick={() => setActionError('')}>Cerrar</button>
                  </div>
                )}
                <PoleQuickActions
                  pole={pole}
                  pendingKey={pendingAction}
                  onAction={async (simulation_type) => {
                    if (!onSimulate || pendingAction) return;
                    try {
                      setActionError('');
                      setPendingAction(simulation_type);
                      await onSimulate(pole, simulation_type);
                    } catch (error) {
                      setActionError(error?.message || 'No se pudo ejecutar la acción.');
                    } finally {
                      setPendingAction('');
                    }
                  }}
                />
              </section>
            </div>
          )}

          {tab === 'devices' && <PoleDevicesTab devices={pole.devices} />}
          {tab === 'events' && <PoleEventsTab events={pole.events} />}
          {tab === 'maintenance' && (
            <PoleMaintenanceTab maintenance={pole.maintenance} onCreate={() => onCreateMaintenance && onCreateMaintenance(pole)} />
          )}
          {tab === 'telemetry' && <PoleTelemetryTab telemetry={pole.telemetry} />}
          {tab === 'traceability' && (
            <div className="pole-event-list">
              {(pole.audit || []).length === 0 ? (
                <p className="pole-tab-empty">Sin registros de trazabilidad.</p>
              ) : (
                pole.audit.map((a) => (
                  <article key={a.pole_audit_log_id} className="pole-event-item">
                    <div className="pole-event-head">
                      <strong>{actionLabel(a.action)}</strong>
                      <span className="pole-soft">{new Date(a.created_at).toLocaleString()}</span>
                    </div>
                    <p className="pole-soft">{a.user_name || 'Sistema'} · {a.description || '—'}</p>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function InfoRow({ icon, label, value, mono }) {
  return (
    <div className="pole-info-row">
      <span className="pole-info-label">{icon}{label}</span>
      <span className={`pole-info-value ${mono ? 'mono-cell' : ''}`}>{value}</span>
    </div>
  );
}

export default PoleDetailPanel;


