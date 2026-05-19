function MapAlertsPanel({ alerts, onAction }) {
  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Alertas del mapa</h3>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Poste</th>
              <th>Zona</th>
              <th>Riesgo</th>
              <th>Hora</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id}>
                <td>{alert.type}</td>
                <td>{alert.poleId}</td>
                <td>{alert.zone}</td>
                <td>{alert.risk}</td>
                <td>{alert.time}</td>
                <td>{alert.status}</td>
                <td>
                  <div className="inline-actions">
                    <button type="button" onClick={() => onAction('focus', alert)}>Ver poste</button>
                    <button type="button" onClick={() => onAction('review', alert)}>En revisión</button>
                    <button type="button" onClick={() => onAction('resolve', alert)}>Resuelta</button>
                    <button type="button" onClick={() => onAction('false_positive', alert)}>Falso positivo</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default MapAlertsPanel;
