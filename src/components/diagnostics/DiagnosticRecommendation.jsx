function DiagnosticRecommendation({ diagnostic }) {
  if (!diagnostic) return null;
  return (
    <article className="dashboard-card">
      <h4>{diagnostic.title}</h4>
      <p>{diagnostic.recommended_action}</p>
      {diagnostic.energy_recommendation ? <p className="muted-cell">{diagnostic.energy_recommendation}</p> : null}
    </article>
  );
}

export default DiagnosticRecommendation;
