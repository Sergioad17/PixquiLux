import { Settings, History, RefreshCw } from 'lucide-react';

const STATUS_MAP = {
  estable: { label: 'Configuración estable', cls: 'ok' },
  pendiente: { label: 'Cambios pendientes', cls: 'warn' },
  revision: { label: 'Revisión requerida', cls: 'crit' }
};

function SettingsHeader({ status = 'estable', onAudit, onRefresh, refreshing }) {
  const s = STATUS_MAP[status] || STATUS_MAP.estable;
  return (
    <header className="set-header">
      <div className="set-header-title">
        <div className="set-header-icon"><Settings size={22} /></div>
        <div>
          <h2>Configuración</h2>
          <p>Administración general del sistema PixquiLux</p>
        </div>
      </div>
      <div className="set-header-actions">
        <span className={`set-status-pill ${s.cls}`}>{s.label}</span>
        <button type="button" className="set-btn ghost" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw size={14} /> {refreshing ? 'Actualizando…' : 'Actualizar'}
        </button>
        <button type="button" className="set-btn ghost" onClick={onAudit}>
          <History size={14} /> Trazabilidad
        </button>
      </div>
    </header>
  );
}

export default SettingsHeader;
