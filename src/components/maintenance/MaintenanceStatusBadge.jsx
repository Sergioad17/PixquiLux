const STATUS_TONE = {
  pending: 'warn',
  in_review: 'soft',
  assigned: 'soft',
  in_progress: 'neutral',
  completed: 'ok',
  closed: 'ok',
  cancelled: 'critical'
};

const STATUS_FALLBACK = {
  pending: 'Pendiente',
  in_review: 'En revisión',
  assigned: 'Asignado',
  in_progress: 'En proceso',
  completed: 'Atendido',
  closed: 'Cerrado',
  cancelled: 'Cancelado'
};

function MaintenanceStatusBadge({ code, name }) {
  const tone = STATUS_TONE[code] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {name || STATUS_FALLBACK[code] || code || 'N/A'}
    </span>
  );
}

export default MaintenanceStatusBadge;
