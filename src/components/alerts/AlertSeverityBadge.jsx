const SEVERITY_TONE = {
  info: 'neutral',
  low: 'soft',
  medium: 'warn',
  high: 'critical',
  critical: 'critical'
};

const SEVERITY_FALLBACK = {
  info: 'Informativo',
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
  critical: 'Crítico'
};

function AlertSeverityBadge({ code, name }) {
  const tone = SEVERITY_TONE[code] || 'neutral';
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {name || SEVERITY_FALLBACK[code] || code || 'N/A'}
    </span>
  );
}

export default AlertSeverityBadge;

