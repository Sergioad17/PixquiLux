function ZoneLayer({ zones, showMonitored, showUnmonitored, showHeatMap, onSelectZone }) {
  const heatTone = {
    bajo: 'heat-low',
    medio: 'heat-medium',
    alto: 'heat-high',
    critico: 'heat-critical'
  };

  return (
    <>
      {zones.map((zone) => {
        const shouldShow = zone.monitored ? showMonitored : showUnmonitored;
        if (!shouldShow) return null;

        return (
          <button
            key={zone.id}
            type="button"
            className={`zone-layer ${zone.monitored ? 'zone-monitored' : 'zone-unmonitored'} ${showHeatMap ? heatTone[zone.heatLevel] || '' : ''}`}
            style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.width}%`, height: `${zone.height}%` }}
            onClick={() => onSelectZone(zone)}
            title={zone.monitored ? zone.name : 'Zona fuera de cobertura del sistema'}
          >
            <span>{zone.name}</span>
          </button>
        );
      })}
    </>
  );
}

export default ZoneLayer;
