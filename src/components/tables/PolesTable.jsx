import { CheckCircle, AlertCircle, Power } from 'lucide-react';

function PolesTable({ rows }) {
  const getStatusIcon = (status) => {
    const statusLower = status?.toLowerCase() || '';
    if (statusLower.includes('activo') || statusLower.includes('ok') || statusLower.includes('operativo')) {
      return <CheckCircle size={16} style={{ color: 'var(--ok-green)' }} />;
    }
    if (statusLower.includes('alerta') || statusLower.includes('warning') || statusLower.includes('baja')) {
      return <AlertCircle size={16} style={{ color: 'var(--light-yellow)' }} />;
    }
    if (statusLower.includes('inactivo') || statusLower.includes('off') || statusLower.includes('sin_conexion')) {
      return <Power size={16} style={{ color: 'var(--neutral-gray)' }} />;
    }
    return <AlertCircle size={16} style={{ color: 'var(--alert-red)' }} />;
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Zona</th>
            <th>Estado</th>
            <th>Última revisión</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td style={{ fontWeight: '500' }}>{row.id}</td>
              <td>{row.zone}</td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {getStatusIcon(row.status)}
                  <span>{row.status}</span>
                </div>
              </td>
              <td style={{ color: 'var(--neutral-gray)', fontSize: '13px' }}>{row.lastCheck}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default PolesTable;
