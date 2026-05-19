function MaintenanceReportModal({ open, poles, onClose, onSubmit }) {
  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      poleId: form.get('poleId'),
      zone: form.get('zone'),
      fault: form.get('fault'),
      priority: form.get('priority'),
      description: form.get('description'),
      status: form.get('status')
    });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h3>Reporte de mantenimiento</h3>
        <label>Poste<select name="poleId">{poles.map((pole) => <option key={pole.id} value={pole.id}>{pole.id}</option>)}</select></label>
        <label>Zona<input name="zone" defaultValue={poles[0]?.zoneName || ''} /></label>
        <label>Tipo de falla<select name="fault"><option>Luminaria apagada</option><option>Baja iluminación</option><option>Luminaria parpadeando</option><option>Sensor de movimiento con falla</option><option>Sensor de corriente con falla</option><option>Cámara obstruida</option><option>Sin comunicación</option><option>Vandalismo</option><option>Otro</option></select></label>
        <label>Prioridad<select name="priority"><option>Baja</option><option>Media</option><option>Alta</option><option>Crítica</option></select></label>
        <label>Descripción<textarea name="description" rows="3" /></label>
        <label>Estado<select name="status"><option>Pendiente</option><option>En revisión</option><option>Atendido</option><option>Cerrado</option></select></label>
        <div className="modal-actions"><button type="button" onClick={onClose}>Cancelar</button><button type="submit">Guardar reporte</button></div>
      </form>
    </div>
  );
}

export default MaintenanceReportModal;
