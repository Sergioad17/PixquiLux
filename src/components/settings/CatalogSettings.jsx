import { useEffect, useState, useCallback } from 'react';
import { Boxes, Pencil, Check, RotateCcw } from 'lucide-react';
import { settingsApi } from '../../services/settingsApi.js';
import { SectionCard } from './SettingsField.jsx';

/**
 * Consulta y edición de nombre de catálogos básicos.
 * No se permite eliminar (pueden estar usados por registros históricos);
 * desactivar un catálogo no afecta registros anteriores.
 */
function CatalogSettings({ onError, onSaved }) {
  const [catalogs, setCatalogs] = useState({});
  const [active, setActive] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null); // { id, name }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await settingsApi.getCatalogs();
      setCatalogs(data || {});
      setActive((prev) => prev || Object.keys(data || {})[0] || '');
    } catch (e) {
      onError?.(e.message || 'No se pudieron cargar los catálogos.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const saveItem = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await settingsApi.updateCatalogItem(active, editing.id, { name: editing.name });
      onSaved?.('Catálogo actualizado.');
      setEditing(null);
      await load();
    } catch (e) {
      onError?.(e.message || 'No se pudo actualizar el catálogo.');
    } finally {
      setSaving(false);
    }
  };

  const keys = Object.keys(catalogs);
  const current = catalogs[active];

  return (
    <div className="set-section">
      <SectionCard title="Catálogos del sistema"
        description="Solo se permite renombrar. No se eliminan catálogos usados por registros históricos.">
        <div className="set-warn info">
          <Boxes size={15} /> Los códigos son estables; solo cambia el nombre visible.
        </div>

        <div className="set-catalog-layout">
          <aside className="set-catalog-nav">
            {keys.map((k) => (
              <button key={k} type="button"
                className={`set-catalog-tab ${active === k ? 'is-active' : ''}`}
                onClick={() => { setActive(k); setEditing(null); }}>
                {catalogs[k].label}
              </button>
            ))}
          </aside>

          <div className="set-table-wrap">
            {loading && <p className="set-empty">Cargando catálogos…</p>}
            {!loading && current && (
              <table className="set-table">
                <thead>
                  <tr><th>Código</th><th>Nombre</th><th>Acción</th></tr>
                </thead>
                <tbody>
                  {current.items.map((it) => (
                    <tr key={it.id}>
                      <td><code>{it.code}</code></td>
                      <td>
                        {editing?.id === it.id
                          ? <input className="set-input" value={editing.name}
                              onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))} />
                          : it.name}
                      </td>
                      <td className="set-row-actions">
                        {editing?.id === it.id ? (
                          <>
                            <button type="button" className="set-icon-btn" title="Guardar"
                              disabled={saving} onClick={saveItem}>
                              <Check size={15} />
                            </button>
                            <button type="button" className="set-icon-btn" title="Cancelar"
                              disabled={saving} onClick={() => setEditing(null)}>
                              <RotateCcw size={15} />
                            </button>
                          </>
                        ) : (
                          <button type="button" className="set-icon-btn" title="Renombrar"
                            onClick={() => setEditing({ id: it.id, name: it.name })}>
                            <Pencil size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

export default CatalogSettings;
