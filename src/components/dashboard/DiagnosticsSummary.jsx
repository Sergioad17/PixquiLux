import { Sparkles, Target, AlertCircle } from 'lucide-react';

const priorityMap = {
  Alta: 'critical',
  Media: 'warn',
  Baja: 'ok'
};

function DiagnosticsSummary({ diagnostics }) {
  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Diagnostico inteligente</h3>
      </div>
      <ul className="stack-list diagnostics-list">
        {diagnostics.map((item) => {
          const tone = priorityMap[item.priority] || 'warn';
          return (
            <li key={item.id} className="diagnostic-item">
              <div className="diagnostic-head">
                <span className={`diagnostic-icon diagnostic-icon-${tone}`}>
                  <Sparkles size={14} />
                </span>
                <p className="diagnostic-message">{item.message}</p>
                <span className={`badge badge-${tone}`}>{item.priority}</span>
              </div>

              <div className="diagnostic-meta">
                <div className="diagnostic-meta-item">
                  <AlertCircle size={13} />
                  <span><strong>Motivo:</strong> {item.reason}</span>
                </div>
                <div className="diagnostic-meta-item">
                  <Target size={13} />
                  <span><strong>Accion:</strong> {item.action}</span>
                </div>
              </div>

              <p className="diagnostic-target">{item.target}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default DiagnosticsSummary;
