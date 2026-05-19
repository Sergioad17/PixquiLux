import {
  UserPlus, ClipboardList, Eye, Loader, CheckCircle2, XCircle, RotateCcw
} from 'lucide-react';

function MaintenanceQuickActions({ report, onAssign, onWorkOrder, onStatus, onClose, onCancel }) {
  const closed = ['closed', 'cancelled'].includes(report.status_code);

  const actions = [
    { key: 'work_order', label: 'Crear orden de trabajo', icon: <ClipboardList size={14} />, onClick: onWorkOrder, disabled: closed },
    { key: 'assign',      label: 'Asignar técnico',        icon: <UserPlus size={14} />,      onClick: onAssign, disabled: closed },
    { key: 'in_review',   label: 'Marcar en revisión',     icon: <Eye size={14} />,           onClick: () => onStatus('in_review'), disabled: closed },
    { key: 'in_progress', label: 'Marcar en proceso',      icon: <Loader size={14} />,        onClick: () => onStatus('in_progress'), disabled: closed },
    { key: 'completed',   label: 'Marcar atendido',        icon: <CheckCircle2 size={14} />,  onClick: () => onStatus('completed'), disabled: closed },
    { key: 'close',       label: 'Cerrar reporte',         icon: <CheckCircle2 size={14} />,  onClick: onClose, disabled: closed },
    { key: 'cancel',      label: 'Cancelar reporte',       icon: <XCircle size={14} />,       onClick: onCancel, disabled: closed },
    { key: 'restore',     label: 'Restaurar poste a activo', icon: <RotateCcw size={14} />,   onClick: () => onStatus('completed'), disabled: closed || !report.pole_id }
  ];

  return (
    <div className="maintenance-quick-actions">
      {actions.map((a) => (
        <button key={a.key} type="button" onClick={a.onClick} disabled={a.disabled}>
          {a.icon} {a.label}
        </button>
      ))}
    </div>
  );
}

export default MaintenanceQuickActions;
