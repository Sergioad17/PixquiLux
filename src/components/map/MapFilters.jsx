import { Layers, Cctv, MapPinned } from 'lucide-react';

const statusOptions = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'low_light', label: 'Baja iluminación' },
  { value: 'failure', label: 'Falla' },
  { value: 'alert', label: 'Alerta' },
  { value: 'offline', label: 'Sin conexión' }
];

const typeOptions = [
  { value: 'all', label: 'Todos los tipos' },
  { value: 'basic', label: 'Poste básico' },
  { value: 'smart', label: 'Poste inteligente' }
];

const layerOptions = [
  { key: 'poles', label: 'Postes' },
  { key: 'monitored', label: 'Zonas monitoreadas' },
  { key: 'alerts', label: 'Alertas' },
  { key: 'heatMap', label: 'Mapa de calor' },
  { key: 'unmonitored', label: 'Zonas no monitoreadas' },
  { key: 'routes', label: 'Trayectos' }
];

function MapFilters({ filters, zones, onChange }) {
  return (
    <section className="dashboard-card map-filters-pro">
      <div className="filters-row">
        <div className="filter-field">
          <label htmlFor="f-status">
            <Layers size={13} />
            Estado
          </label>
          <select id="f-status" value={filters.status} onChange={(e) => onChange('status', e.target.value)}>
            {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="f-type">
            <Cctv size={13} />
            Tipo
          </label>
          <select id="f-type" value={filters.type} onChange={(e) => onChange('type', e.target.value)}>
            {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="f-zone">
            <MapPinned size={13} />
            Zona
          </label>
          <select id="f-zone" value={filters.zone} onChange={(e) => onChange('zone', e.target.value)}>
            <option value="all">Todas las zonas</option>
            {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
          </select>
        </div>
      </div>

      <div className="filters-layers">
        <p className="filters-layers-title">Capas visibles</p>
        <div className="filters-layers-list">
          {layerOptions.map((layer) => {
            const active = !!filters.layers[layer.key];
            return (
              <button
                key={layer.key}
                type="button"
                className={`layer-chip ${active ? 'layer-chip-active' : ''}`}
                onClick={() => onChange('layer', layer.key)}
                aria-pressed={active}
              >
                <span className="layer-chip-dot" />
                {layer.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default MapFilters;
