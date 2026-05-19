import { useEffect, useState, useCallback } from 'react';
import { X, History } from 'lucide-react';
import { settingsApi } from '../../services/settingsApi.js';

/**
 * Auditoría de configuración. Solo lectura: no se permite borrar.
 * filterKey opcional para ver la trazabilidad de una sola sección.
 */
function SettingsAuditModal({ filterKey = '', onClose }) {
  const [filters, setFilters] = useState({
    setting_key: filterKey,
    action: '',
    user_id: '',
    date_from: '',
    date_to: '',
    page: 1,
    limit: 50
  });
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const clean = {};
      Object.entries(filters).forEach(([k, v]) => { if (v !== '' && v != null) clean[k] = v; });
      const res = await settingsApi.getSettingsAudit(clean);
      setRows(res?.rows || []);
      setPagination(res?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      setError(e.message || 'No se pudo cargar la auditoría.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const onChange = (k, v) => setFilters((p) => ({ ...p, [k]: v, page: 1 }));

  return (
    <div className="set-modal-overlay" role="dialog" aria-modal="true">
      <div className="set-modal-card set-modal-wide">
        <header className="set-modal-head">
          <h3><History size={16} /> Auditoría de configuración</h3>
          <button type="button" className="set-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>

        <div className="set-modal-body">
          <div className="set-audit-filters">
            <input className="set-input" placeholder="Sección / clave"
              value={filters.setting_key} onChange={(e) => onChange('setting_key', e.target.value)} />
            <input className="set-input" placeholder="Acción"
              value={filters.action} onChange={(e) => onChange('action', e.target.value)} />
            <input className="set-input" type="date"
              value={filters.date_from} onChange={(e) => onChange('date_from', e.target.value)} />
            <input className="set-input" type="date"
              value={filters.date_to} onChange={(e) => onChange('date_to', e.target.value)} />
          </div>

          {error && <div className="set-error-banner">{error}</div>}

          <div className="set-table-wrap">
            <table className="set-table">
              <thead>
                <tr>
                  <th>Fecha</th><th>Usuario</th><th>Sección</th>
                  <th>Acción</th><th>Descripción</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={5} className="set-empty">Cargando…</td></tr>}
                {!loading && rows.length === 0 && (
                  <tr><td colSpan={5} className="set-empty">Sin cambios registrados.</td></tr>
                )}
                {!loading && rows.map((r) => (
                  <tr key={r.settings_audit_log_id}>
                    <td>{new Date(r.created_at).toLocaleString('es-MX')}</td>
                    <td>{r.user_name || 'Sistema'}</td>
                    <td><code>{r.setting_key || '—'}</code></td>
                    <td>{r.action}</td>
                    <td>
                      {r.description}
                      {(r.previous_data || r.new_data) && (
                        <details className="set-audit-diff">
                          <summary>Ver valores</summary>
                          <div className="set-audit-diff-grid">
                            <div>
                              <strong>Anterior</strong>
                              <pre>{JSON.stringify(r.previous_data, null, 2)}</pre>
                            </div>
                            <div>
                              <strong>Nuevo</strong>
                              <pre>{JSON.stringify(r.new_data, null, 2)}</pre>
                            </div>
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="set-pagination">
            <span>
              {pagination.total
                ? `${rows.length} de ${pagination.total} · página ${pagination.page} de ${pagination.pages}`
                : 'Sin registros.'}
            </span>
            <div>
              <button type="button" disabled={(filters.page || 1) <= 1 || loading}
                onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, (p.page || 1) - 1) }))}>
                ← Anterior
              </button>
              <button type="button" disabled={(pagination.page || 1) >= (pagination.pages || 1) || loading}
                onClick={() => setFilters((p) => ({ ...p, page: (p.page || 1) + 1 }))}>
                Siguiente →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsAuditModal;
