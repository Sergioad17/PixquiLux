function SafeRouteLayer({ route, visible }) {
  if (!visible || !route?.path?.length) return null;

  return (
    <div className="safe-route-layer">
      {route.path.map((point, index) => (
        <div key={`${point}-${index}`} className="safe-route-node">
          <span>{point}</span>
          {index < route.path.length - 1 ? <small>→</small> : null}
        </div>
      ))}
      <p>
        <strong>{route.safetyLevel}</strong> | {route.distance} | {route.eta}
      </p>
    </div>
  );
}

export default SafeRouteLayer;
