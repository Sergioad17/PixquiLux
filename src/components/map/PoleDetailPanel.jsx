import {
  X,
  Cctv,
  Lamp,
  Activity,
  Radio,
  Zap,
  HandHelping,
  AlertCircle,
  History,
  Wrench,
  CheckCircle2,
  Sun,
  Eye,
  PlayCircle
} from 'lucide-react';

const statusMap = {
  active: { label: 'Activo', tone: 'ok' },
  low_light: { label: 'Baja iluminación', tone: 'warn' },
  failure: { label: 'Falla', tone: 'critical' },
  alert: { label: 'Alerta', tone: 'critical' },
  offline: { label: 'Sin conexión', tone: 'neutral' }
};

const riskMap = {
  bajo: { label: 'Bajo', tone: 'ok' },
  medio: { label: 'Medio', tone: 'warn' },
  alto: { label: 'Alto', tone: 'warn' },
  critico: { label: 'Crítico', tone: 'critical' }
};

function PoleDetailPanel({ pole, onClose, onAction }) {
  if (!pole) return null;

  const isSmart = pole.type === 'smart';
  const status = statusMap[pole.status] || { label: pole.status, tone: 'neutral' };
  const risk = riskMap[pole.riskLevel] || { label: pole.riskLevel, tone: 'neutral' };

  return (
    <div className="map-pole-drawer-backdrop" onClick={onClose}>
      <aside className="map-pole-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="map-pole-drawer-head">
          <div className="map-pole-drawer-id-block">
            <span className="map-pole-drawer-id">{pole.id}</span>
            <p className="map-pole-drawer-label">{pole.label}</p>
            <div className="map-pole-drawer-chips">
              <span className={`pole-tooltip-chip pole-tooltip-chip-${status.tone}`}>{status.label}</span>
              <span className={`pole-tooltip-chip pole-tooltip-chip-${risk.tone}`}>Riesgo {risk.label}</span>
              <span className="pole-tooltip-chip pole-tooltip-chip-info">
                {isSmart ? 'Inteligente' : 'Básico'}
              </span>
              {pole.isGateway && <span className="pole-tooltip-chip pole-tooltip-chip-info">Gateway</span>}
            </div>
          </div>
          <button type="button" className="pole-detail-close" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <div className="map-pole-drawer-body">
          <div className="map-pole-drawer-grid">
            <DetailSection icon={<Activity size={14} />} title="Ubicación y red">
              <div className="map-pole-info-list">
                <InfoRow label="Zona" value={pole.zoneName} />
                <InfoRow label="Última conexión" value={pole.lastConnection} />
                <InfoRow
                  label="Coordenadas"
                  value={`${pole.latitude}, ${pole.longitude}`}
                  mono
                />
              </div>
            </DetailSection>

            <DetailSection icon={<Lamp size={14} />} title="Alumbrado">
              <div className="pole-progress">
                <div className="pole-progress-head">
                  <span>Intensidad</span>
                  <strong>{pole.lightIntensity}%</strong>
                </div>
                <div className="kpi-progress">
                  <div
                    className={`kpi-progress-bar ${
                      pole.lightIntensity === 0 ? 'kpi-progress-critical'
                        : pole.lightIntensity <= 40 ? 'kpi-progress-energy'
                        : pole.lightIntensity <= 70 ? 'kpi-progress-warn'
                        : 'kpi-progress-ok'
                    }`}
                    style={{ width: `${pole.lightIntensity}%` }}
                  />
                </div>
              </div>
              <div className="detail-grid">
                <DetailItem label="Modo ahorro" value={pole.lightIntensity > 0 && pole.lightIntensity <= 40 ? 'Sí' : 'No'} />
                <DetailItem label="Luminaria" value={pole.lightIntensity > 0 ? 'Encendida' : 'Apagada'} />
                <DetailItem label="Fotocelda" value={pole.devices?.ldr ? 'Activa' : 'Inactiva'} />
                <DetailItem label="Consumo" value={pole.lightIntensity > 70 ? 'Alto' : 'Normal'} />
              </div>
            </DetailSection>

            <DetailSection icon={<Radio size={14} />} title="Sensores">
              <div className="detail-grid">
                <DetailItem label="PIR" value={pole.devices?.pir ? 'Activo' : 'Inactivo'} active={pole.devices?.pir} />
                <DetailItem label="LDR" value={pole.devices?.ldr ? 'Activo' : 'Inactivo'} active={pole.devices?.ldr} />
                <DetailItem label="Corriente" value={pole.devices?.currentSensor ? 'Activo' : 'Inactivo'} active={pole.devices?.currentSensor} />
                <DetailItem label="Botón de ayuda" value={pole.devices?.helpButton ? 'Disponible' : 'No disponible'} active={pole.devices?.helpButton} />
                <DetailItem label="Zigbee" value={pole.devices?.zigbee ? 'Activo' : 'Inactivo'} active={pole.devices?.zigbee} />
                <DetailItem label="Gateway" value={pole.isGateway ? 'Asociado' : 'N/A'} active={pole.isGateway} />
              </div>
            </DetailSection>

            {isSmart && (
              <DetailSection icon={<Cctv size={14} />} title="Dispositivos inteligentes">
                <div className="detail-grid">
                  <DetailItem label="Cámara PTZ" value={pole.devices?.camera ? 'Activa' : 'Inactiva'} active={pole.devices?.camera} />
                  <DetailItem label="Visión nocturna" value={pole.devices?.nightVision ? 'Activa' : 'Inactiva'} active={pole.devices?.nightVision} />
                  <DetailItem label="Visión térmica" value={pole.devices?.thermalVision ? 'Activa' : 'Inactiva'} active={pole.devices?.thermalVision} />
                  <DetailItem label="Micrófono" value={pole.devices?.microphone ? 'Activo' : 'Inactivo'} active={pole.devices?.microphone} />
                  <DetailItem label="Bocina" value={pole.devices?.speaker ? 'Disponible' : 'No'} active={pole.devices?.speaker} />
                  <DetailItem label="Edge AI" value={pole.devices?.edgeAI ? 'Activo' : 'Inactivo'} active={pole.devices?.edgeAI} />
                  <DetailItem label="Módem 4G" value={pole.devices?.modem4G ? 'Activo' : 'Inactivo'} active={pole.devices?.modem4G} />
                </div>
              </DetailSection>
            )}

            <DetailSection icon={<AlertCircle size={14} />} title="Último evento" wide>
              <p className="pole-last-event">{pole.lastEvent}</p>
            </DetailSection>

            <DetailSection icon={<PlayCircle size={14} />} title="Acciones rápidas" wide>
              <div className="pole-actions-grid">
                <ActionBtn icon={<Zap size={14} />} onClick={() => onAction('simulate_failure', pole)}>Simular falla</ActionBtn>
                <ActionBtn icon={<Sun size={14} />} onClick={() => onAction('simulate_low_light', pole)}>Baja iluminación</ActionBtn>
                <ActionBtn icon={<HandHelping size={14} />} onClick={() => onAction('simulate_help_button', pole)}>Botón de ayuda</ActionBtn>
                <ActionBtn icon={<Activity size={14} />} onClick={() => onAction('simulate_movement', pole)}>Movimiento</ActionBtn>
                {isSmart && (
                  <>
                    <ActionBtn icon={<Eye size={14} />} onClick={() => onAction('simulate_camera_obstructed', pole)}>Cámara obstruida</ActionBtn>
                    <ActionBtn icon={<Activity size={14} />} onClick={() => onAction('simulate_abrupt_movement', pole)}>Movimiento brusco</ActionBtn>
                  </>
                )}
                <ActionBtn icon={<Wrench size={14} />} onClick={() => onAction('set_maintenance', pole)}>Mantenimiento</ActionBtn>
                <ActionBtn icon={<CheckCircle2 size={14} />} primary onClick={() => onAction('mark_attended', pole)}>Marcar atendido</ActionBtn>
                <ActionBtn icon={<History size={14} />} onClick={() => onAction('view_history', pole)}>Historial</ActionBtn>
              </div>
            </DetailSection>
          </div>
        </div>
      </aside>
    </div>
  );
}

function DetailSection({ icon, title, children, wide }) {
  return (
    <section className={`pole-detail-section map-pole-section ${wide ? 'map-pole-section-wide' : ''}`}>
      <h4 className="pole-detail-section-title">
        {icon}
        {title}
      </h4>
      {children}
    </section>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div className="map-pole-info-row">
      <span>{label}</span>
      <strong className={mono ? 'mono-cell' : ''}>{value}</strong>
    </div>
  );
}

function DetailItem({ label, value, active }) {
  return (
    <div className={`detail-item ${active === false ? 'detail-item-off' : ''}`}>
      <span className="detail-item-label">{label}</span>
      <span className="detail-item-value">{value}</span>
    </div>
  );
}

function ActionBtn({ icon, onClick, children, primary }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pole-action-btn ${primary ? 'pole-action-btn-primary' : ''}`}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

export default PoleDetailPanel;
