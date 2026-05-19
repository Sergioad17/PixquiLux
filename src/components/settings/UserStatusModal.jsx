import { useState } from 'react';
import { X } from 'lucide-react';

const STATUSES = [
  { code: 'active', label: 'Activo' },
  { code: 'inactive', label: 'Inactivo' },
  { code: 'blocked', label: 'Bloqueado' }
];

/**
 * Cambia el estado de acceso del usuario. No hay borrado físico:
 * "Bloqueado" es la baja lógica de acceso.
 */
function UserStatusModal({ user, saving, onConfirm, onClose }) {
  const [statusCode, setStatusCode] = useState(user?.status_code || 'active');
  const [note, setNote] = useState('');

  return (
    <div className="set-modal-overlay" role="dialog" aria-modal="true">
      <div className="set-modal-card">
        <header className="set-modal-head">
          <h3>Cambiar estado · {user?.full_name}</h3>
          <button type="button" className="set-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </header>
        <div className="set-modal-body">
          <label className="set-field">
            <span className="set-field-label">Nuevo estado</span>
            <select className="set-input" value={statusCode}
              onChange={(e) => setStatusCode(e.target.value)}>
              {STATUSES.map((s) => <option key={s.code} value={s.code}>{s.label}</option>)}
            </select>
          </label>
          <label className="set-field">
            <span className="set-field-label">Nota (opcional, recomendada)</span>
            <textarea className="set-input" rows={3} value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Motivo del cambio de estado…" />
          </label>
          {statusCode === 'blocked' && (
            <div className="set-warn">El usuario no podrá iniciar sesión hasta reactivarlo.</div>
          )}
        </div>
        <footer className="set-modal-foot">
          <button type="button" className="set-btn ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="button" className="set-btn primary" disabled={saving}
            onClick={() => onConfirm(user.user_id, { status_code: statusCode, note })}>
            {saving ? 'Guardando…' : 'Aplicar cambio'}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default UserStatusModal;
