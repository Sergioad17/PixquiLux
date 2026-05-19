import { Search } from 'lucide-react';

function AlertsToolbar({ filters, onChange, catalogs }) {
  const zones = catalogs?.zones || [];

  return (
    <div className="alerts-toolbar">
      <label className="pole-field pole-field-search">
        <span>Buscar</span>
        <div className="pole-search-wrap">
          <Search size={14} />
          <input
            value={filters.search || ''}
            onChange={(e) => onChange('search', e.target.value)}
            placeholder="ID, poste, zona, descripción"
          />
        </div>
      </label>

      <label className="pole-field">
        <span>Categoría</span>
        <select value={filters.category || ''} onChange={(e) => onChange('category', e.target.value)}>
          <option value="">Todas</option>
          <option value="alumbrado">Alumbrado</option>
          <option value="seguridad">Seguridad</option>
          <option value="ruta">Ruta</option>
          <option value="energia">Energía</option>
          <option value="mantenimiento">Mantenimiento</option>
          <option value="sistema">Sistema</option>
        </select>
      </label>

      <label className="pole-field">
        <span>Severidad</span>
        <select value={filters.severity || ''} onChange={(e) => onChange('severity', e.target.value)}>
          <option value="">Todas</option>
          <option value="info">Informativo</option>
          <option value="low">Bajo</option>
          <option value="medium">Medio</option>
          <option value="high">Alto</option>
          <option value="critical">Crítico</option>
        </select>
      </label>

      <label className="pole-field">
        <span>Estado</span>
        <select value={filters.status || ''} onChange={(e) => onChange('status', e.target.value)}>
          <option value="">Todos</option>
          <option value="open">Abierta</option>
          <option value="acknowledged">Reconocida</option>
          <option value="in_review">En revisión</option>
          <option value="resolved">Resuelta</option>
          <option value="false_positive">Falso positivo</option>
        </select>
      </label>

      <label className="pole-field">
        <span>Zona</span>
        <select value={filters.zone_id || ''} onChange={(e) => onChange('zone_id', e.target.value)}>
          <option value="">Todas</option>
          {zones.map((z) => (
            <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>
          ))}
        </select>
      </label>

      <label className="pole-field pole-check">
        <input
          type="checkbox"
          checked={!!filters.only_critical}
          onChange={(e) => onChange('only_critical', e.target.checked)}
        />
        <span>Solo críticas</span>
      </label>

      <label className="pole-field pole-check">
        <input
          type="checkbox"
          checked={!!filters.only_open}
          onChange={(e) => onChange('only_open', e.target.checked)}
        />
        <span>Solo pendientes</span>
      </label>
    </div>
  );
}

export default AlertsToolbar;

