import { MODULE_LABEL } from './logsConstants.js';

function LogTypeBadge({ module }) {
  const code = String(module || 'sistema').toLowerCase();
  const label = MODULE_LABEL[code] || code;
  return (
    <span className={`log-badge-module log-badge-module-${code}`}>
      {label}
    </span>
  );
}

export default LogTypeBadge;
