import { useSettingDraft } from './useSettingDraft.js';
import {
  ToggleField, NumberField, SelectField, TagsField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  enabled: true, allowedDomains: [], autoCreateUsers: true, newUsersPending: true,
  defaultRoleCode: 'citizen', sessionTimeoutMinutes: 120, onlyVerifiedEmails: true
};

function AuthSettings({ settings, roles = [], onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'auth.google', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Inicio de sesión con Google"
        description="PixquiLux usa exclusivamente Google OAuth / OpenID Connect. No existe registro manual ni contraseñas.">
        <div className="set-warn info">
          El acceso solo es por Google. No se gestionan contraseñas ni <code>password_hash</code>.
        </div>
        <ToggleField label="Google OAuth habilitado" value={draft.enabled}
          onChange={(v) => setField('enabled', v)}
          hint="(no se puede desactivar: es el único método seguro)" disabled />
        <TagsField label="Dominios permitidos" value={draft.allowedDomains}
          onChange={(v) => setField('allowedDomains', v)}
          hint="vacío = cualquier dominio. Ej: itsmante.edu.mx, gmail.com" />
        <ToggleField label="Permitir usuarios nuevos automáticamente" value={draft.autoCreateUsers}
          onChange={(v) => setField('autoCreateUsers', v)} />
        <ToggleField label="Usuarios nuevos quedan pendientes de autorización"
          value={draft.newUsersPending} onChange={(v) => setField('newUsersPending', v)} />
        <ToggleField label="Permitir solo correos verificados por Google"
          value={draft.onlyVerifiedEmails} onChange={(v) => setField('onlyVerifiedEmails', v)} />
        <div className="set-grid-2">
          <SelectField label="Rol por defecto para usuarios nuevos" value={draft.defaultRoleCode}
            onChange={(v) => setField('defaultRoleCode', v)}
            options={roles.length
              ? roles.map((r) => ({ value: r.role_code, label: r.role_name }))
              : [{ value: 'citizen', label: 'Usuario ciudadano' }]} />
          <NumberField label="Cierre de sesión automático (minutos)"
            value={draft.sessionTimeoutMinutes} onChange={(v) => setField('sessionTimeoutMinutes', v)} />
        </div>
        <SectionActions
          onSave={() => onSaveSetting('auth.google', draft, { label: 'Inicio de sesión', sensitive: true })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('auth.google')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default AuthSettings;
