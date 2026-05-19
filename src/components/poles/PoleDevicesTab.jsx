const STATUS_TONE = {
  active: 'ok',
  inactive: 'neutral',
  failure: 'critical',
  obstructed: 'warn',
  maintenance: 'info'
};

function PoleDevicesTab({ devices = [] }) {
  if (!devices.length) {
    return <p className="pole-tab-empty">Este poste aún no tiene dispositivos registrados.</p>;
  }

  return (
    <div className="pole-tab-table">
      <table>
        <thead>
          <tr>
            <th>Dispositivo</th>
            <th>Código</th>
            <th>Estado</th>
            <th>Firmware</th>
            <th>Última conexión</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => {
            const tone = STATUS_TONE[d.status_code] || 'neutral';
            return (
              <tr key={d.device_id || d.device_code}>
                <td>{d.type_name || d.type_code}</td>
                <td className="mono-cell">{d.device_code}</td>
                <td><span className={`pole-badge pole-badge-${tone}`}>{d.status_name}</span></td>
                <td>{d.firmware_version || '—'}</td>
                <td>{d.last_seen_at ? new Date(d.last_seen_at).toLocaleString() : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default PoleDevicesTab;
