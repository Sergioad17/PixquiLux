import { useEffect, useState } from 'react';
import { useSettingDraft } from './useSettingDraft.js';
import {
  TextField, SelectField, SectionCard, SectionActions
} from './SettingsField.jsx';

const GENERAL_DEFAULTS = {
  systemName: 'PixquiLux', publicName: 'PixquiLux', mode: 'simulacion',
  language: 'es', dateFormat: 'DD/MM/YYYY', distanceUnit: 'metros',
  energyUnit: 'kWh', timezone: 'America/Mexico_City', logoUrl: '', location: ''
};

function OrganizationSettings({ settings, organization, onSaveSetting, onSaveOrganization, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'general.parameters', GENERAL_DEFAULTS);

  const [org, setOrg] = useState(organization || {});
  useEffect(() => { setOrg(organization || {}); }, [organization]);
  const orgDirty = JSON.stringify(org) !== JSON.stringify(organization || {});

  return (
    <div className="set-section">
      <SectionCard title="Datos de la organización"
        description="Identidad de la entidad que opera el sistema.">
        <div className="set-grid-2">
          <TextField label="Nombre de la organización" value={org.organization_name}
            onChange={(v) => setOrg((p) => ({ ...p, organization_name: v }))} />
          <SelectField label="Tipo" value={org.organization_type}
            onChange={(v) => setOrg((p) => ({ ...p, organization_type: v }))}
            options={[
              { value: 'municipio', label: 'Municipio' },
              { value: 'institucion', label: 'Institución' },
              { value: 'empresa', label: 'Empresa' },
              { value: 'prototipo', label: 'Prototipo' }
            ]} />
          <TextField label="Correo de contacto" type="email" value={org.contact_email}
            onChange={(v) => setOrg((p) => ({ ...p, contact_email: v }))} />
          <TextField label="Teléfono de contacto" value={org.contact_phone}
            onChange={(v) => setOrg((p) => ({ ...p, contact_phone: v }))} />
        </div>
        <SectionActions
          onSave={() => onSaveOrganization(org, { label: 'Datos de la organización' })}
          dirty={orgDirty} saving={saving} />
      </SectionCard>

      <SectionCard title="Parámetros generales"
        description="Ajustes globales del sistema PixquiLux.">
        <div className="set-grid-2">
          <TextField label="Nombre del sistema" value={draft.systemName}
            onChange={(v) => setField('systemName', v)} />
          <TextField label="Nombre público del sistema" value={draft.publicName}
            onChange={(v) => setField('publicName', v)} />
          <SelectField label="Modo actual" value={draft.mode}
            onChange={(v) => setField('mode', v)}
            options={[
              { value: 'simulacion', label: 'Simulación' },
              { value: 'produccion', label: 'Producción' },
              { value: 'pruebas', label: 'Pruebas' }
            ]} />
          <SelectField label="Idioma" value={draft.language}
            onChange={(v) => setField('language', v)}
            options={[{ value: 'es', label: 'Español' }]} />
          <TextField label="Zona horaria" value={draft.timezone}
            onChange={(v) => setField('timezone', v)} />
          <SelectField label="Formato de fecha" value={draft.dateFormat}
            onChange={(v) => setField('dateFormat', v)}
            options={[
              { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
              { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
              { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' }
            ]} />
          <SelectField label="Unidad de distancia" value={draft.distanceUnit}
            onChange={(v) => setField('distanceUnit', v)}
            options={[
              { value: 'metros', label: 'Metros' },
              { value: 'kilometros', label: 'Kilómetros' }
            ]} />
          <SelectField label="Unidad de energía" value={draft.energyUnit}
            onChange={(v) => setField('energyUnit', v)}
            options={[
              { value: 'W', label: 'W' },
              { value: 'kWh', label: 'kWh' }
            ]} />
          <TextField label="Logo / ícono (URL)" value={draft.logoUrl}
            onChange={(v) => setField('logoUrl', v)} placeholder="https://…" />
          <TextField label="Ubicación general (opcional)" value={draft.location}
            onChange={(v) => setField('location', v)} />
        </div>
        <SectionActions
          onSave={() => onSaveSetting('general.parameters', draft, { label: 'Parámetros generales' })}
          onReset={reset}
          dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('general.parameters')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default OrganizationSettings;
