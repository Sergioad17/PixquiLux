import { Search } from 'lucide-react';

function PolesToolbar({ filters, onChange, catalogs }) {
  return (
    <div className="poles-toolbar">
      <label className="pole-field pole-field-search">
        <span>Buscar</span>
        <div className="pole-search-wrap">
          <Search size={14} />
          <input
            value={filters.search}
            onChange={(e) => onChange('search', e.target.value)}
            placeholder="Código, etiqueta o zona"
          />
        </div>
      </label>

      <label className="pole-field">
        <span>Tipo</span>
        <select value={filters.type} onChange={(e) => onChange('type', e.target.value)}>
          <option value="">Todos</option>
          <option value="basic">Poste básico</option>
          <option value="smart">Poste inteligente</option>
        </select>
      </label>

      <label className="pole-field">
        <span>Estado</span>
        <select value={filters.status} onChange={(e) => onChange('status', e.target.value)}>
          <option value="">Todos</option>
          {catalogs.pole_statuses.map((s) => (
            <option key={s.pole_status_id} value={s.status_code}>{s.status_name}</option>
          ))}
        </select>
      </label>

      <label className="pole-field">
        <span>Zona</span>
        <select value={filters.zone_id} onChange={(e) => onChange('zone_id', e.target.value)}>
          <option value="">Todas</option>
          {catalogs.zones.map((z) => (
            <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>
          ))}
        </select>
      </label>

      <label className="pole-field">
        <span>Riesgo</span>
        <select value={filters.risk} onChange={(e) => onChange('risk', e.target.value)}>
          <option value="">Todos</option>
          <option value="bajo">Bajo</option>
          <option value="medio">Medio</option>
          <option value="alto">Alto</option>
          <option value="critico">Crítico</option>
        </select>
      </label>

      <label className="pole-field pole-check">
        <input
          type="checkbox"
          checked={!!filters.include_disabled}
          onChange={(e) => onChange('include_disabled', e.target.checked)}
        />
        <span>Incluir deshabilitados</span>
      </label>
    </div>
  );
}

export default PolesToolbar;
