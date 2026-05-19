const STATUS_TONE = {
  open: 'critical',
  acknowledged: 'warn',
  in_review: 'info',
  resolved: 'ok',
  false_positive: 'neutral'
};

const STATUS_FALLBACK = {
  open: 'Abierta',
  acknowledged: 'Reconocida',
  in_review: 'En revisión',
  resolved: 'Resuelta',
  false_positive: 'Falso positivo'
};

function AlertStatusBadge({ code, name }) {
  const tone = STATUS_TONE[code] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {name || STATUS_FALLBACK[code] || code || 'N/A'}
    </span>
  );
}

export default AlertStatusBadge;
