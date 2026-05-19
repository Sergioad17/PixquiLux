import { useSettingDraft } from './useSettingDraft.js';
import {
  NumberField, ToggleField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  maxSessionMinutes: 120, requireVerifiedEmail: true, blockInactiveUsers: true,
  onlyAdminsInSettings: true, logSensitiveActions: true, blockPhysicalDelete: true,
  logicalDeleteOnly: true, requireNoteForCriticalActions: true, readOnlyMode: false
};

const SENSITIVE_ACTIONS = [
  'Cambiar permisos', 'Dar de baja poste', 'Resolver alerta crítica',
  'Cerrar mantenimiento crítico', 'Cambiar reglas de diagnóstico',
  'Limpiar simulación', 'Cambiar configuración de energía'
];

function SecuritySettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'security.config', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Parámetros de seguridad">
        <NumberField label="Tiempo máximo de sesión (minutos)"
          value={draft.maxSessionMinutes} onChange={(v) => setField('maxSessionMinutes', v)} />
        <ToggleField label="Requerir correo verificado"
          value={draft.requireVerifiedEmail} onChange={(v) => setField('requireVerifiedEmail', v)} />
        <ToggleField label="Bloquear usuarios inactivos"
          value={draft.blockInactiveUsers} onChange={(v) => setField('blockInactiveUsers', v)} />
        <ToggleField label="Solo administradores pueden entrar a Configuración"
          value={draft.onlyAdminsInSettings} onChange={(v) => setField('onlyAdminsInSettings', v)} />
        <ToggleField label="Registrar acciones sensibles en bitácora"
          value={draft.logSensitiveActions} onChange={(v) => setField('logSensitiveActions', v)} />
        <ToggleField label="Bloquear eliminación física"
          value={draft.blockPhysicalDelete} onChange={(v) => setField('blockPhysicalDelete', v)} />
        <ToggleField label="Permitir baja lógica solamente"
          value={draft.logicalDeleteOnly} onChange={(v) => setField('logicalDeleteOnly', v)} />
        <ToggleField label="Requerir nota para acciones críticas"
          value={draft.requireNoteForCriticalActions} onChange={(v) => setField('requireNoteForCriticalActions', v)} />
        <ToggleField label="Activar modo solo lectura (opcional)"
          value={draft.readOnlyMode} onChange={(v) => setField('readOnlyMode', v)} />
        <SectionActions
          onSave={() => onSaveSetting('security.config', draft,
            { label: 'Seguridad', sensitive: true, requireNote: true })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('security.config')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>

      <SectionCard title="Acciones sensibles registradas"
        description="Estas acciones siempre quedan en system_audit_logs y settings_audit_logs.">
        <ul className="set-list">
          {SENSITIVE_ACTIONS.map((a) => <li key={a}>{a}</li>)}
        </ul>
      </SectionCard>
    </div>
  );
}

export default SecuritySettings;
