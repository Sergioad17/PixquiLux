const STATUS_TONE = {
  active: 'info',
  waiting_confirmation: 'warn',
  alert: 'critical',
  completed: 'ok',
  cancelled: 'neutral'
};

const STATUS_FALLBACK = {
  active: 'Activo',
  waiting_confirmation: 'Esperando confirmación',
  alert: 'En alerta',
  completed: 'Finalizado',
  cancelled: 'Cancelado'
};

function RouteStatusBadge({ code, name }) {
  const tone = STATUS_TONE[code] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {name || STATUS_FALLBACK[code] || code || 'N/A'}
    </span>
  );
}

export default RouteStatusBadge;
