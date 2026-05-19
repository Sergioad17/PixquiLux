function PoleTelemetryTab({ telemetry = [] }) {
  if (!telemetry.length) {
    return <p className="pole-tab-empty">No hay lecturas de telemetría recientes.</p>;
  }

  return (
    <div className="pole-tab-table">
      <table>
        <thead>
          <tr>
            <th>Métrica</th>
            <th>Valor</th>
            <th>Calidad</th>
            <th>Origen</th>
            <th>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {telemetry.map((t) => (
            <tr key={t.telemetry_reading_id}>
              <td>{t.metric_name || t.metric_code}</td>
              <td className="mono-cell">
                {Number(t.value_numeric).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                {t.unit ? ` ${t.unit}` : ''}
              </td>
              <td>{t.quality_percent}%</td>
              <td>{t.source}</td>
              <td>{new Date(t.collected_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default PoleTelemetryTab;
