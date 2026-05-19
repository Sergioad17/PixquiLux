import { Plus, RefreshCw } from 'lucide-react';

function MaintenanceHeader({ summary = {}, onCreate, onRefresh, loading }) {
  const now = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  const critical = summary.critical ?? 0;
  const pending = summary.pending ?? 0;

  const tone = critical > 0 ? 'critical' : pending > 0 ? 'warn' : 'ok';
  const label = critical > 0
    ? 'Atención requerida'
    : pending > 0
      ? 'Reportes pendientes'
      : 'Mantenimiento al día';

  return (
    <header className="dashboard-hero">
      <div className="hero-text">
        <span className={`hero-eyebrow eyebrow-${tone}`}>
          <span className="live-dot" />
          {label} · Centro de mantenimiento
        </span>
        <h2 className="hero-title">Mantenimiento</h2>
        <p className="hero-subtitle">
          Gestión de reportes, fallas y órdenes de trabajo del alumbrado público
        </p>
        <div className="map-toolbar-actions" style={{ marginTop: 14 }}>
          <button type="button" className="primary-btn" onClick={onCreate}>
            <Plus size={14} /> Nuevo reporte
          </button>
          <button
            type="button"
            className="map-action-chip map-action-chip-ghost"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>
        </div>
      </div>

      <div className="hero-meta">
        <div className="hero-meta-item">
          <p className="hero-meta-label">Última actualización</p>
          <p className="hero-meta-value">{now}</p>
        </div>
        <div className="hero-meta-divider" />
        <div className="hero-meta-item">
          <p className="hero-meta-label">Pendientes</p>
          <p className="hero-meta-value hero-meta-strong">{pending}</p>
        </div>
        <div className="hero-meta-divider" />
        <div className="hero-meta-item">
          <p className="hero-meta-label">Críticos</p>
          <p className="hero-meta-value">
            <span className={`hero-pill hero-pill-${critical > 0 ? 'critical' : 'ok'}`}>
              {critical}
            </span>
          </p>
        </div>
      </div>
    </header>
  );
}

export default MaintenanceHeader;
