import { Search } from 'lucide-react';

const STATUSES = [
  ['pending', 'Pendiente'],
  ['in_review', 'En revisión'],
  ['assigned', 'Asignado'],
  ['in_progress', 'En proceso'],
  ['completed', 'Atendido'],
  ['closed', 'Cerrado'],
  ['cancelled', 'Cancelado']
];

const PRIORITIES = [
  ['1', 'Baja'], ['2', 'Media baja'], ['3', 'Media'], ['4', 'Alta'], ['5', 'Crítica']
];

function MaintenanceFilters({ filters, onChange, catalogs }) {
  const types = catalogs?.types || [];
  const zones = catalogs?.zones || [];
  const poles = catalogs?.poles || [];
  const users = catalogs?.users || [];

  return (
    <div className="maintenance-toolbar">
      <label className="pole-field pole-field-search">
        <span>Buscar</span>
        <div className="pole-search-wrap">
          <Search size={14} />
          <input
            value={filters.search || ''}
            onChange={(e) => onChange('search', e.target.value)}
            placeholder="ID, poste, zona, tipo o descripción"
          />
        </div>
      </label>

      <label className="pole-field">
        <span>Estado</span>
        <select value={filters.status || ''} onChange={(e) => onChange('status', e.target.value)}>
          <option value="">Todos</option>
          {STATUSES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </label>

      <label className="pole-field">
        <span>Prioridad</span>
        <select value={filters.priority || ''} onChange={(e) => onChange('priority', e.target.value)}>
          <option value="">Todas</option>
          {PRIORITIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </label>

      <label className="pole-field">
        <span>Tipo de reporte</span>
        <select value={filters.type || ''} onChange={(e) => onChange('type', e.target.value)}>
          <option value="">Todos</option>
          {types.map((t) => <option key={t.type_code} value={t.type_code}>{t.type_name}</option>)}
        </select>
      </label>

      <label className="pole-field">
        <span>Zona</span>
        <select value={filters.zone_id || ''} onChange={(e) => onChange('zone_id', e.target.value)}>
          <option value="">Todas</option>
          {zones.map((z) => <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>)}
        </select>
      </label>

      <label className="pole-field">
        <span>Poste</span>
        <select value={filters.pole_id || ''} onChange={(e) => onChange('pole_id', e.target.value)}>
          <option value="">Todos</option>
          {poles.map((p) => (
            <option key={p.pole_id} value={p.pole_id}>
              {p.pole_code}{p.public_label ? ` · ${p.public_label}` : ''}
            </option>
          ))}
        </select>
      </label>

      <label className="pole-field">
        <span>Responsable</span>
        <select value={filters.assigned_to || ''} onChange={(e) => onChange('assigned_to', e.target.value)}>
          <option value="">Todos</option>
          {users.map((u) => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
        </select>
      </label>

      <label className="pole-field">
        <span>Fecha inicial</span>
        <input type="date" value={filters.date_from || ''} onChange={(e) => onChange('date_from', e.target.value)} />
      </label>

      <label className="pole-field">
        <span>Fecha final</span>
        <input type="date" value={filters.date_to || ''} onChange={(e) => onChange('date_to', e.target.value)} />
      </label>

      <label className="pole-field pole-check">
        <input type="checkbox" checked={!!filters.only_critical}
          onChange={(e) => onChange('only_critical', e.target.checked)} />
        <span>Solo críticos</span>
      </label>

      <label className="pole-field pole-check">
        <input type="checkbox" checked={!!filters.only_open}
          onChange={(e) => onChange('only_open', e.target.checked)} />
        <span>Solo abiertos</span>
      </label>

      <label className="pole-field pole-check">
        <input type="checkbox" checked={!!filters.only_from_alert}
          onChange={(e) => onChange('only_from_alert', e.target.checked)} />
        <span>Desde alerta</span>
      </label>

      <label className="pole-field pole-check">
        <input type="checkbox" checked={!!filters.only_from_diagnostic}
          onChange={(e) => onChange('only_from_diagnostic', e.target.checked)} />
        <span>Desde diagnóstico</span>
      </label>
    </div>
  );
}

export default MaintenanceFilters;
