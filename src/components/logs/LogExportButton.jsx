import { useState } from 'react';
import { Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { logsApi } from '../../services/logsApi.js';

/**
 * Botón compuesto para exportar la bitácora con los filtros actuales.
 * Soporta CSV y JSON. Reutilizable fuera del header (por ejemplo, debajo
 * de la tabla o dentro del modal de detalle/línea de tiempo).
 */
function LogExportButton({ filters = {}, label = 'Exportar' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handle = async (format) => {
    setBusy(true);
    setError('');
    try {
      await logsApi.exportLogs({ ...filters, format });
    } catch (e) {
      setError(e.message || 'No se pudo exportar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        <button
          type="button"
          className="map-action-chip"
          onClick={() => handle('csv')}
          disabled={busy}
          title="Descargar CSV"
        >
          <FileSpreadsheet size={14} /> {busy ? '…' : `${label} CSV`}
        </button>
        <button
          type="button"
          className="map-action-chip map-action-chip-ghost"
          onClick={() => handle('json')}
          disabled={busy}
          title="Descargar JSON"
        >
          <FileJson size={14} /> {busy ? '…' : `${label} JSON`}
        </button>
        <button
          type="button"
          className="map-action-chip map-action-chip-ghost"
          onClick={() => handle('csv')}
          disabled={busy}
          aria-hidden="true"
          tabIndex={-1}
          style={{ display: 'none' }}
        >
          <Download size={14} /> oculto
        </button>
      </div>
      {error && <small style={{ color: '#fda4af', fontSize: 11 }}>{error}</small>}
    </div>
  );
}

export default LogExportButton;
