import { AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';

function AlertsList({ alerts }) {
  const getAlertIcon = (level) => {
    switch (level?.toLowerCase()) {
      case 'crítica':
      case 'critical':
        return <AlertCircle size={18} style={{ color: 'var(--alert-red)' }} />;
      case 'advertencia':
      case 'medio':
      case 'alto':
      case 'warning':
        return <AlertTriangle size={18} style={{ color: 'var(--light-yellow)' }} />;
      case 'ok':
      case 'normal':
      case 'bajo':
        return <CheckCircle size={18} style={{ color: 'var(--ok-green)' }} />;
      default:
        return <AlertCircle size={18} style={{ color: 'var(--neutral-gray)' }} />;
    }
  };

  return (
    <section className="panel">
      <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>
        Alertas recientes
      </h3>
      <ul className="alerts-list">
        {alerts.length === 0 ? (
          <li style={{ padding: '20px', textAlign: 'center', color: 'var(--neutral-gray)' }}>
            No hay alertas
          </li>
        ) : (
          alerts.map((alert) => (
            <li key={alert.id} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flexShrink: 0 }}>{getAlertIcon(alert.level)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>{alert.id}</strong>
                <p style={{ margin: 0, color: 'var(--neutral-gray)', fontSize: '13px' }}>{alert.detail}</p>
              </div>
              <div className="alert-meta" style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <span style={{ fontSize: '12px' }}>{alert.zone}</span>
                <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text)' }}>{alert.level}</span>
                <span style={{ fontSize: '12px' }}>{alert.time}</span>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

export default AlertsList;

