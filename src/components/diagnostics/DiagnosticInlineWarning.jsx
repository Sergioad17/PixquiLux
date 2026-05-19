import DiagnosticBadge from './DiagnosticBadge';

function DiagnosticInlineWarning({ diagnostic }) {
  if (!diagnostic) return null;
  return (
    <div className="poles-error-banner">
      <DiagnosticBadge riskLevel={diagnostic.risk_level} />
      <span>{diagnostic.title}</span>
    </div>
  );
}

export default DiagnosticInlineWarning;
