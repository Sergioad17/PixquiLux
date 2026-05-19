const RISK_TONE = { bajo: 'ok', medio: 'warn', alto: 'warn', critico: 'critical' };
const RISK_LABEL = { bajo: 'Riesgo bajo', medio: 'Riesgo medio', alto: 'Riesgo alto', critico: 'Riesgo crítico' };

function RouteRiskBadge({ risk, score }) {
  const tone = RISK_TONE[risk] || 'neutral';
  const label = RISK_LABEL[risk] || (risk ? `Riesgo ${risk}` : 'Sin clasificar');
  return (
    <span className={`pole-badge pole-badge-${tone}`}>
      {label}{typeof score === 'number' ? ` · ${score}` : ''}
    </span>
  );
}

export default RouteRiskBadge;
