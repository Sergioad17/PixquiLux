const PRIORITY_META = {
  1: { tone: 'ok',       label: 'Baja' },
  2: { tone: 'soft',     label: 'Media baja' },
  3: { tone: 'warn',     label: 'Media' },
  4: { tone: 'critical', label: 'Alta' },
  5: { tone: 'critical', label: 'Crítica' }
};

function MaintenancePriorityBadge({ priority }) {
  const meta = PRIORITY_META[Number(priority)] || PRIORITY_META[3];
  return (
    <span className={`pole-badge pole-badge-${meta.tone}`}>
      {meta.label}
    </span>
  );
}

export default MaintenancePriorityBadge;
