import { Cpu, User, FlaskConical, Radio, Camera, Bot } from 'lucide-react';
import { SOURCE_LABEL } from './logsConstants.js';

const SOURCE_ICON = {
  system: <Cpu size={11} />,
  auto: <Bot size={11} />,
  user: <User size={11} />,
  simulation: <FlaskConical size={11} />,
  sensor: <Radio size={11} />,
  camera: <Camera size={11} />
};

function LogSourceBadge({ source }) {
  const code = String(source || 'system').toLowerCase();
  const label = SOURCE_LABEL[code] || code;
  return (
    <span className={`log-badge-source log-badge-source-${code}`}>
      {SOURCE_ICON[code] || null}
      {label}
    </span>
  );
}

export default LogSourceBadge;
