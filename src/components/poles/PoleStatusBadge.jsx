const STATUS_TONE = {
  active: 'ok',
  low_light: 'warn',
  failure: 'critical',
  alert: 'critical',
  offline: 'neutral',
  disabled: 'neutral',
  maintenance: 'info'
};

const STATUS_FALLBACK = {
  active: 'Activo',
  low_light: 'Baja iluminación',
  failure: 'Falla detectada',
  alert: 'Alerta',
  offline: 'Sin conexión',
  disabled: 'Deshabilitado',
  maintenance: 'En mantenimiento'
};

function PoleStatusBadge({ statusCode, statusName }) {
  const code = (statusCode || '').toLowerCase();
  const tone = STATUS_TONE[code] || 'neutral';
  const label = statusName || STATUS_FALLBACK[code] || statusCode || 'N/A';
  return <span className={`pole-badge pole-badge-${tone}`}>{label}</span>;
}

export default PoleStatusBadge;
