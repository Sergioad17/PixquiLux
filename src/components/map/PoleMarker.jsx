import PoleTooltip from './PoleTooltip';

const statusClass = {
  active: 'pole-active',
  low_light: 'pole-low-light',
  failure: 'pole-failure',
  alert: 'pole-alert',
  offline: 'pole-offline'
};

function PoleMarker({ pole, selected, highlighted, onHover, onLeave, onClick }) {
  const className = [
    'pole-marker',
    statusClass[pole.status] || 'pole-offline',
    pole.type === 'smart' ? 'pole-smart' : 'pole-basic',
    selected ? 'pole-selected' : '',
    highlighted ? 'pole-highlighted' : ''
  ].join(' ');

  return (
    <button
      type="button"
      className={className}
      style={{ left: `${pole.x}%`, top: `${pole.y}%` }}
      onMouseEnter={() => onHover(pole)}
      onMouseLeave={onLeave}
      onClick={() => onClick(pole)}
      aria-label={`Poste ${pole.id}`}
    >
      <span>{pole.type === 'smart' ? 'C' : 'L'}</span>
      <div className="pole-tooltip-wrap">
        <PoleTooltip pole={pole} />
      </div>
    </button>
  );
}

export default PoleMarker;
