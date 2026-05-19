import { useSettingDraft } from './useSettingDraft.js';
import { ToggleField, SectionCard, SectionActions } from './SettingsField.jsx';

const DEFAULTS = {
  channels: { app: true, push: false, email: false, sms: false },
  events: {
    help_button: true, no_response: true, out_of_route: true, unmonitored_zone: true,
    critical_alert: true, smart_pole_offline: true, gateway_offline: true,
    critical_maintenance: true, critical_diagnostic: true
  },
  rules: {
    notifyTrustedOnEmergency: true, notifyTrustedOnNoResponse: true,
    notifyTrustedOnOutOfRoute: true, notifySafeArrival: false,
    notifyAdminsOnCriticalAlert: true, notifyMaintenanceOnCriticalFault: true
  }
};

const CHANNELS = [
  ['app', 'App'], ['push', 'Push móvil (futuro)'],
  ['email', 'Correo electrónico (futuro)'], ['sms', 'SMS (futuro)']
];
const EVENTS = [
  ['help_button', 'Botón de ayuda presionado'],
  ['no_response', 'Usuario no responde en trayecto'],
  ['out_of_route', 'Usuario sale de ruta segura'],
  ['unmonitored_zone', 'Usuario entra a zona no monitoreada'],
  ['critical_alert', 'Alerta crítica generada'],
  ['smart_pole_offline', 'Poste inteligente sin comunicación'],
  ['gateway_offline', 'Gateway sin conexión'],
  ['critical_maintenance', 'Mantenimiento crítico creado'],
  ['critical_diagnostic', 'Diagnóstico crítico generado']
];
const RULES = [
  ['notifyTrustedOnEmergency', 'Notificar contacto de confianza en emergencia'],
  ['notifyTrustedOnNoResponse', 'Notificar contacto si usuario no responde'],
  ['notifyTrustedOnOutOfRoute', 'Notificar contacto si sale de ruta'],
  ['notifySafeArrival', 'Notificar llegada segura (opcional)'],
  ['notifyAdminsOnCriticalAlert', 'Notificar a administradores en alertas críticas'],
  ['notifyMaintenanceOnCriticalFault', 'Notificar a mantenimiento en fallas críticas']
];

function NotificationSettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'notifications.config', DEFAULTS);

  return (
    <div className="set-section">
      <div className="set-warn info">
        Aún no hay integración de envío real. Las notificaciones se registran de forma simulada.
      </div>
      <SectionCard title="Canales">
        {CHANNELS.map(([k, label]) => (
          <ToggleField key={k} label={label} value={draft.channels?.[k]}
            onChange={(v) => setField(`channels.${k}`, v)} />
        ))}
      </SectionCard>
      <SectionCard title="Eventos notificables">
        {EVENTS.map(([k, label]) => (
          <ToggleField key={k} label={label} value={draft.events?.[k]}
            onChange={(v) => setField(`events.${k}`, v)} />
        ))}
      </SectionCard>
      <SectionCard title="Reglas de notificación">
        {RULES.map(([k, label]) => (
          <ToggleField key={k} label={label} value={draft.rules?.[k]}
            onChange={(v) => setField(`rules.${k}`, v)} />
        ))}
        <SectionActions
          onSave={() => onSaveSetting('notifications.config', draft, { label: 'Notificaciones' })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('notifications.config')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default NotificationSettings;
