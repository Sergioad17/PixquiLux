import { Cctv, Lamp } from 'lucide-react';

function PoleTypeBadge({ poleType, modelName, compact = false }) {
  const smart = poleType === 'smart';
  const Icon = smart ? Cctv : Lamp;
  const label = compact
    ? (smart ? 'Inteligente' : 'Básico')
    : (modelName || (smart ? 'Inteligente' : 'Básico'));
  return (
    <span className={`pole-badge pole-badge-${smart ? 'info' : 'soft'}`}>
      <Icon size={12} strokeWidth={1.8} />
      <span>{label}</span>
    </span>
  );
}

export default PoleTypeBadge;
