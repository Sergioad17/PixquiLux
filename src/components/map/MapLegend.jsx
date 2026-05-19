function MapLegend() {
  const items = [
    { color: '#22c55e', label: 'Activo' },
    { color: '#facc15', label: 'Baja iluminación' },
    { color: '#ef4444', label: 'Falla / Alerta' },
    { color: '#60a5fa', label: 'Inteligente' },
    { color: '#94a3b8', label: 'Sin conexión / monitoreo' }
  ];

  return (
    <section className="dashboard-card map-legend-card">
      <ul className="legend-list-pro">
        {items.map((item) => (
          <li key={item.label}>
            <span className="legend-dot" style={{ background: item.color }} />
            <span>{item.label}</span>
          </li>
        ))}
        <li>
          <span className="legend-line legend-safe" />
          <span>Ruta segura</span>
        </li>
        <li>
          <span className="legend-line legend-blocked" />
          <span>Ruta con advertencia</span>
        </li>
      </ul>
    </section>
  );
}

export default MapLegend;
