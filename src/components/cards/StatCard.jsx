function StatCard({ label, value, status }) {
  return (
    <article className={`stat-card stat-${status}`}>
      <p>{label}</p>
      <h3>{value}</h3>
    </article>
  );
}

export default StatCard;
