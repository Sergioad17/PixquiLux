import { useSettingDraft } from './useSettingDraft.js';
import {
  NumberField, SelectField, ToggleField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  riskLow: 25, riskMedium: 50, riskHigh: 75, riskCritical: 90,
  noResponseSeconds: 120, helpButtonPriority: 'critica',
  cameraObstructedPriority: 'alta', poleOffRoutePriority: 'alta',
  requireNoteToCloseCritical: true, requireHumanReviewDangerousObject: true,
  requireHumanReviewScream: true
};

const PRIORITIES = [
  { value: 'baja', label: 'Baja' }, { value: 'media', label: 'Media' },
  { value: 'alta', label: 'Alta' }, { value: 'critica', label: 'Crítica' }
];

function AlertRulesSettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'alerts.rules', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Umbrales de riesgo" description="Valores de 0 a 100.">
        <div className="set-grid-2">
          <NumberField label="Riesgo bajo" value={draft.riskLow} onChange={(v) => setField('riskLow', v)} />
          <NumberField label="Riesgo medio" value={draft.riskMedium} onChange={(v) => setField('riskMedium', v)} />
          <NumberField label="Riesgo alto" value={draft.riskHigh} onChange={(v) => setField('riskHigh', v)} />
          <NumberField label="Riesgo crítico" value={draft.riskCritical} onChange={(v) => setField('riskCritical', v)} />
          <NumberField label="Segundos para alerta sin respuesta"
            value={draft.noResponseSeconds} onChange={(v) => setField('noResponseSeconds', v)} />
        </div>
      </SectionCard>

      <SectionCard title="Prioridades automáticas">
        <div className="set-grid-2">
          <SelectField label="Botón de ayuda" value="critica" options={PRIORITIES} disabled
            hint="El botón de ayuda siempre es crítico." onChange={() => {}} />
          <SelectField label="Cámara obstruida" value={draft.cameraObstructedPriority}
            onChange={(v) => setField('cameraObstructedPriority', v)} options={PRIORITIES} />
          <SelectField label="Poste apagado en ruta frecuente" value={draft.poleOffRoutePriority}
            onChange={(v) => setField('poleOffRoutePriority', v)} options={PRIORITIES} />
        </div>
      </SectionCard>

      <SectionCard title="Reglas de cierre y revisión humana">
        <ToggleField label="Requerir nota para cerrar alerta crítica"
          value={draft.requireNoteToCloseCritical}
          onChange={(v) => setField('requireNoteToCloseCritical', v)} />
        <ToggleField label="Requerir revisión humana para posible objeto peligroso"
          value disabled hint="(obligatorio por seguridad)" onChange={() => {}} />
        <ToggleField label="Requerir revisión humana para grito o movimiento brusco"
          value={draft.requireHumanReviewScream}
          onChange={(v) => setField('requireHumanReviewScream', v)} />
        <SectionActions
          onSave={() => onSaveSetting('alerts.rules',
            { ...draft, helpButtonPriority: 'critica', requireHumanReviewDangerousObject: true },
            { label: 'Reglas de alertas', sensitive: true })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('alerts.rules')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default AlertRulesSettings;
