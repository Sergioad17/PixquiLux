function DiagnosticBadge({ riskLevel = 'medio' }) {
  const tone = riskLevel === 'critico' ? 'critical' : riskLevel === 'alto' ? 'warn' : riskLevel === 'bajo' ? 'ok' : 'base';
  return <span className={`badge badge-${tone}`}>{riskLevel}</span>;
}

export default DiagnosticBadge;
