function RouteCalculatorModal({ open, zones, onClose, onSubmit }) {
  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({ origin: form.get('origin'), destination: form.get('destination') });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h3>Calcular ruta segura</h3>
        <label>Origen<select name="origin">{zones.map((zone) => <option key={zone.id} value={zone.name}>{zone.name}</option>)}</select></label>
        <label>Destino<select name="destination">{zones.map((zone) => <option key={zone.id} value={zone.name}>{zone.name}</option>)}</select></label>
        <div className="modal-actions"><button type="button" onClick={onClose}>Cancelar</button><button type="submit">Calcular</button></div>
      </form>
    </div>
  );
}

export default RouteCalculatorModal;
