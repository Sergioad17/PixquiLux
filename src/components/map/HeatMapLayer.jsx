function HeatMapLayer({ zones, visible, onSelectZone }) {
  if (!visible) return null;

  return (
    <div className="heatmap-summary">
      {zones.map((zone) => (
        <button key={zone.id} type="button" onClick={() => onSelectZone(zone)} className={`heat-badge heat-${zone.heatLevel}`}>
          {zone.name} - {zone.heatLevel}
        </button>
      ))}
    </div>
  );
}

export default HeatMapLayer;
