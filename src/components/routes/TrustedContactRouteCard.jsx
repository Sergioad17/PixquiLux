import { Phone, Mail, ShieldCheck, UserPlus } from 'lucide-react';

function TrustedContactRouteCard({ contact, active, onAdd }) {
  if (!contact) {
    return (
      <article className="dashboard-card trusted-contact-card trusted-contact-card-empty">
        <header>
          <h4><ShieldCheck size={14} /> Contacto de confianza</h4>
        </header>
        <p className="pole-soft">
          No hay contacto activo. Agrega uno para recibir notificaciones simuladas durante los trayectos.
        </p>
        {onAdd && (
          <button type="button" className="primary-btn" onClick={onAdd}>
            <UserPlus size={14} /> Agregar contacto
          </button>
        )}
      </article>
    );
  }

  return (
    <article className="dashboard-card trusted-contact-card">
      <header>
        <h4><ShieldCheck size={14} /> Contacto de confianza</h4>
        <span className={`pole-badge pole-badge-${active ? 'ok' : 'neutral'}`}>
          {active ? 'Notificaciones activas' : 'Sin notificaciones'}
        </span>
      </header>
      <div className="trusted-contact-body">
        <strong>{contact.contact_name}</strong>
        <span className="pole-soft">{contact.relationship || 'Sin relación'}</span>
        <div className="trusted-contact-channels">
          {contact.phone && <span><Phone size={12} /> {contact.phone}</span>}
          {contact.email && <span><Mail size={12} /> {contact.email}</span>}
        </div>
        <p className="pole-soft trusted-contact-note">
          Las notificaciones de este prototipo se registran en la base de datos. No se envían SMS ni correos reales.
        </p>
      </div>
      {onAdd && (
        <button type="button" className="map-action-chip" onClick={onAdd}>
          <UserPlus size={14} /> Agregar otro contacto
        </button>
      )}
    </article>
  );
}

export default TrustedContactRouteCard;
