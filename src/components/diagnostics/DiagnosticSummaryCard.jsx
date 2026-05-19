import DiagnosticBadge from './DiagnosticBadge';

function DiagnosticSummaryCard({ summary = {}, onRun }) {
  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Motor de diagnóstico</h3>
        <button type="button" className="map-action-chip" onClick={onRun}>Ejecutar diagnóstico</button>
      </div>
      <p>Total: {summary.total || 0} · Activos: {summary.active || 0} · Críticos: {summary.critical || 0}</p>
      <div className="stack-list">
        {(summary.energy_recommendations || []).slice(0, 3).map((item) => (
          <div key={item.diagnostic_id} className="diagnostic-meta-item">{item.energy_recommendation}</div>
        ))}
      </div>
      <DiagnosticBadge riskLevel={(summary.critical || 0) > 0 ? 'critico' : (summary.high || 0) > 0 ? 'alto' : 'medio'} />
    </section>
  );
}

export default DiagnosticSummaryCard;
