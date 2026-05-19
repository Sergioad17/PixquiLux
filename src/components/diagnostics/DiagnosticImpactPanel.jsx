function DiagnosticImpactPanel({ routeImpact, mapImpact }) {
  return (
    <section className="dashboard-card">
      <h3>Impacto transversal</h3>
      <p>Zonas críticas: {(mapImpact?.critical_zones || []).length}</p>
      <p>Postes con diagnóstico activo: {(mapImpact?.active_poles || []).length}</p>
      <p>Penalizaciones de ruta: {(routeImpact?.reasons || []).length}</p>
    </section>
  );
}

export default DiagnosticImpactPanel;
