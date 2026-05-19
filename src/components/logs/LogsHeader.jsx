import { NotebookText, Download, RefreshCw } from 'lucide-react';
import { formatDateTime } from './logsConstants.js';

function LogsHeader({ summary = {}, lastUpdate, onExport, onRefresh, exporting = false, refreshing = false }) {
  const critical = summary.critical_events ?? 0;
  const today    = summary.events_today ?? 0;
  const tone     = critical > 0 ? 'critical' : (today > 0 ? 'warn' : 'ok');
  const label    = critical > 0
    ? 'Eventos críticos en bitácora'
    : (today > 0 ? 'Actividad registrada hoy' : 'Sin actividad reciente');

  return (
    <header className="dashboard-hero">
      <div className="hero-text">
        <span className={`hero-eyebrow eyebrow-${tone}`}>
          <span className="live-dot" />
          {label} · Historial del sistema
        </span>
        <h2 className="hero-title">
          <NotebookText size={20} style={{ verticalAlign: '-3px', marginRight: 6 }} />
          Bitácora
        </h2>
        <p className="hero-subtitle">
          Historial y trazabilidad de eventos, acciones y cambios del sistema.
        </p>
      </div>

      <div className="hero-meta">
        <div className="hero-meta-item">
          <p className="hero-meta-label">Última actualización</p>
          <p className="hero-meta-value">{formatDateTime(lastUpdate)}</p>
        </div>
        <div className="hero-meta-divider" />
        <div className="hero-meta-item">
          <p className="hero-meta-label">Registros hoy</p>
          <p className="hero-meta-value hero-meta-strong">{today}</p>
        </div>
        <div className="hero-meta-divider" />
        <div className="hero-meta-item">
          <p className="hero-meta-label">Críticos</p>
          <p className="hero-meta-value">
            <span className={`hero-pill hero-pill-${critical > 0 ? 'critical' : 'ok'}`}>{critical}</span>
          </p>
        </div>

        <div className="hero-meta-divider" />
        <div className="hero-meta-item" style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="map-action-chip map-action-chip-ghost"
            onClick={onRefresh}
            disabled={refreshing}
            title="Recargar bitácora"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            Actualizar
          </button>
          <button
            type="button"
            className="map-action-chip"
            onClick={onExport}
            disabled={exporting}
            title="Exportar registros con filtros aplicados"
          >
            <Download size={14} />
            {exporting ? 'Exportando…' : 'Exportar registros'}
          </button>
        </div>
      </div>
    </header>
  );
}

export default LogsHeader;
