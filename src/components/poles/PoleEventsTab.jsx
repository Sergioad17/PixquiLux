const SEVERITY_TONE = {
  info: 'neutral',
  low: 'soft',
  medium: 'warn',
  high: 'critical',
  critical: 'critical'
};

function PoleEventsTab({ events = [] }) {
  if (!events.length) {
    return <p className="pole-tab-empty">No hay eventos recientes para este poste.</p>;
  }

  return (
    <ul className="pole-event-list">
      {events.map((e) => {
        const tone = SEVERITY_TONE[e.severity_code] || 'neutral';
        return (
          <li key={e.event_id} className="pole-event-item">
            <div className="pole-event-head">
              <span className={`pole-badge pole-badge-${tone}`}>{e.severity_name || e.severity_code}</span>
              <span className="pole-soft">{new Date(e.occurred_at).toLocaleString()}</span>
            </div>
            <h5>{e.title}</h5>
            <p className="pole-soft">{e.description || e.event_name}</p>
            <div className="pole-event-foot">
              <span>Categoría: {e.category}</span>
              <span>Estado: {e.event_status_name || e.event_status_code}</span>
              <span>Riesgo: {e.risk_score}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default PoleEventsTab;
