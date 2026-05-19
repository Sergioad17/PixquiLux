import { Search } from 'lucide-react';
import { MODULE_LABEL, SOURCE_LABEL } from './logsConstants.js';

function LogsFilters({ filters, onChange, catalogs = {} }) {
  const zones = catalogs?.zones || [];
  const poles = catalogs?.poles || [];
  const actions = catalogs?.actions || [];

  return (
    <>
      <div className="logs-toolbar">
        <label className="pole-field pole-field-search">
          <span>Buscar</span>
          <div className="pole-search-wrap">
            <Search size={14} />
            <input
              value={filters.search || ''}
              onChange={(e) => onChange('search', e.target.value)}
              placeholder="Descripción, poste, zona, usuario, módulo"
            />
          </div>
        </label>

        <label className="pole-field">
          <span>Módulo</span>
          <select value={filters.module_name || ''} onChange={(e) => onChange('module_name', e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(MODULE_LABEL).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
        </label>

        <label className="pole-field">
          <span>Origen</span>
          <select value={filters.source || ''} onChange={(e) => onChange('source', e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(SOURCE_LABEL).map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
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
          <span>Fecha inicial</span>
          <input
            type="date"
            value={filters.date_from || ''}
            onChange={(e) => onChange('date_from', e.target.value)}
          />
        </label>

        <label className="pole-field">
          <span>Fecha final</span>
          <input
            type="date"
            value={filters.date_to || ''}
            onChange={(e) => onChange('date_to', e.target.value)}
          />
        </label>

        <label className="pole-field pole-check">
          <input
            type="checkbox"
            checked={!!filters.only_critical}
            onChange={(e) => onChange('only_critical', e.target.checked)}
          />
          <span>Solo críticos</span>
        </label>

        <label className="pole-field pole-check">
          <input
            type="checkbox"
            checked={!!filters.only_auto}
            onChange={(e) => onChange('only_auto', e.target.checked)}
          />
          <span>Solo automáticas</span>
        </label>
      </div>

      <div className="logs-toolbar-row">
        <label className="pole-field">
          <span>Acción</span>
          <select value={filters.action || ''} onChange={(e) => onChange('action', e.target.value)}>
            <option value="">Todas</option>
            {actions.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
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

        <label className="pole-field">
          <span>Poste</span>
          <select value={filters.pole_id || ''} onChange={(e) => onChange('pole_id', e.target.value)}>
            <option value="">Todos</option>
            {poles.map((p) => (
              <option key={p.pole_id} value={p.pole_id}>{p.pole_code}</option>
            ))}
          </select>
        </label>

        <label className="pole-field">
          <span>Usuario (ID)</span>
          <input
            type="number"
            value={filters.user_id || ''}
            onChange={(e) => onChange('user_id', e.target.value)}
            placeholder="—"
          />
        </label>

        <label className="pole-field">
          <span>Entidad</span>
          <select value={filters.entity_type || ''} onChange={(e) => onChange('entity_type', e.target.value)}>
            <option value="">Todas</option>
            <option value="pole">Poste</option>
            <option value="zone">Zona</option>
            <option value="system_event">Alerta / Evento</option>
            <option value="route_session">Trayecto</option>
            <option value="maintenance_report">Mantenimiento</option>
            <option value="diagnostic">Diagnóstico</option>
            <option value="notification">Notificación</option>
            <option value="system">Sistema</option>
          </select>
        </label>

        <label className="pole-field">
          <span>Por página</span>
          <select value={filters.limit || 50} onChange={(e) => onChange('limit', Number(e.target.value))}>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
          </select>
        </label>

        <button
          type="button"
          className="map-action-chip map-action-chip-ghost"
          onClick={() => onChange('__reset__', true)}
          title="Limpiar filtros"
        >
          Limpiar
        </button>

        <span className="poles-toolbar-hint">
          Búsqueda combinada con todos los filtros aplicados.
        </span>
      </div>
    </>
  );
}

export default LogsFilters;
