import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const riskToTone = {
  'Crítico': 'critical',
  Alto: 'warn',
  Medio: 'warn',
  Bajo: 'ok'
};

const statusToTone = {
  Abierta: 'critical',
  'En revisión': 'warn',
  Resuelta: 'ok',
  'Falso positivo': 'neutral'
};

function RecentAlerts({ alerts }) {
  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Alertas recientes</h3>
        <Link to="/alertas" className="text-link">
          Ver todas
          <ChevronRight size={14} />
        </Link>
      </div>
      <div className="table-wrap recent-alerts-table">
        <table>
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Zona</th>
              <th>Poste</th>
              <th>Riesgo</th>
              <th>Hora</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => {
              const riskTone = riskToTone[alert.risk] || 'warn';
              const statusTone = statusToTone[alert.status] || 'neutral';
              return (
                <tr key={alert.id}>
                  <td>
                    <span className="alert-type">{alert.type}</span>
                  </td>
                  <td className="muted-cell">{alert.zone}</td>
                  <td className="mono-cell">{alert.poleId}</td>
                  <td><span className={`badge badge-${riskTone}`}>{alert.risk}</span></td>
                  <td className="muted-cell">{alert.time}</td>
                  <td>
                    <span className={`status-chip status-chip-${statusTone}`}>
                      <span className="status-dot" />
                      {alert.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default RecentAlerts;
