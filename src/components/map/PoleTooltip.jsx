function PoleTooltip({ pole }) {
  if (!pole) return null;

  return (
    <div className="pole-tooltip-card">
      <strong>{pole.id}</strong>
      <p>{pole.type === 'smart' ? 'Poste inteligente con cámara/gateway' : 'Poste básico de monitoreo'}</p>
      <p><strong>Zona:</strong> {pole.zoneName}</p>
      <p><strong>Estado:</strong> {pole.status}</p>
      <p><strong>Luz:</strong> {pole.lightIntensity}%</p>
      <p><strong>Riesgo:</strong> {pole.riskLevel}</p>
      <p><strong>Último evento:</strong> {pole.lastEvent}</p>
      <p><strong>Última conexión:</strong> {pole.lastConnection}</p>
    </div>
  );
}

export default PoleTooltip;
