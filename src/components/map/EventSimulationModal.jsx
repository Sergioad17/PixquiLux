function EventSimulationModal({ open, poles, onClose, onSubmit }) {
  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      poleId: form.get('poleId'),
      type: form.get('type'),
      risk: form.get('risk'),
      description: form.get('description')
    });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h3>Simular evento</h3>
        <label>Poste afectado<select name="poleId">{poles.map((pole) => <option key={pole.id} value={pole.id}>{pole.id}</option>)}</select></label>
        <label>Tipo de evento<select name="type">
          <option>Poste apagado</option><option>Baja iluminación</option><option>Consumo eléctrico anormal</option><option>Botón de ayuda presionado</option><option>Cámara obstruida</option><option>Movimiento detectado</option><option>Movimiento brusco</option><option>Grito o sonido anormal</option><option>Posible objeto peligroso</option><option>Zona no monitoreada</option><option>Poste sin comunicación</option>
        </select></label>
        <label>Nivel de riesgo<select name="risk"><option>Bajo</option><option>Medio</option><option>Alto</option><option>Crítico</option></select></label>
        <label>Descripción<textarea name="description" rows="3" /></label>
        <div className="modal-actions"><button type="button" onClick={onClose}>Cancelar</button><button type="submit">Confirmar</button></div>
      </form>
    </div>
  );
}

export default EventSimulationModal;
