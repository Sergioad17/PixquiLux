import { useSettingDraft } from './useSettingDraft.js';
import {
  NumberField, ToggleField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  savingIntensity: 40, motionIntensity: 70, safeRouteIntensity: 80, emergencyIntensity: 100,
  savingModeIfNoMotion: true, noMotionSecondsToDim: 90, keepFullDuringEmergency: true,
  secondsToNormalAfterEmergency: 120, detectAbnormalConsumption: true,
  abnormalConsumptionThreshold: 500, createMaintenanceOnAbnormal: true
};

function EnergySettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'energy.config', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Intensidades (%)"
        description="Aplican a lighting_commands, pole_current_state y diagnóstico energético.">
        <div className="set-grid-2">
          <NumberField label="Intensidad en modo ahorro" value={draft.savingIntensity}
            onChange={(v) => setField('savingIntensity', v)} />
          <NumberField label="Intensidad por movimiento" value={draft.motionIntensity}
            onChange={(v) => setField('motionIntensity', v)} />
          <NumberField label="Intensidad por trayecto seguro" value={draft.safeRouteIntensity}
            onChange={(v) => setField('safeRouteIntensity', v)} />
          <NumberField label="Intensidad por emergencia" value={draft.emergencyIntensity}
            onChange={(v) => setField('emergencyIntensity', v)}
            hint="Se recomienda mantener en 100." />
        </div>
      </SectionCard>

      <SectionCard title="Reglas de ahorro">
        <ToggleField label="Activar modo ahorro si no hay movimiento"
          value={draft.savingModeIfNoMotion} onChange={(v) => setField('savingModeIfNoMotion', v)} />
        <ToggleField label="Mantener luz al 100% durante emergencia"
          value={draft.keepFullDuringEmergency} onChange={(v) => setField('keepFullDuringEmergency', v)} />
        <ToggleField label="Detectar consumo anormal"
          value={draft.detectAbnormalConsumption} onChange={(v) => setField('detectAbnormalConsumption', v)} />
        <ToggleField label="Generar mantenimiento por consumo anormal"
          value={draft.createMaintenanceOnAbnormal} onChange={(v) => setField('createMaintenanceOnAbnormal', v)} />
        <div className="set-grid-2">
          <NumberField label="Tiempo sin movimiento para bajar intensidad (s)"
            value={draft.noMotionSecondsToDim} onChange={(v) => setField('noMotionSecondsToDim', v)} />
          <NumberField label="Tiempo para volver a normal tras emergencia (s)"
            value={draft.secondsToNormalAfterEmergency} onChange={(v) => setField('secondsToNormalAfterEmergency', v)} />
          <NumberField label="Umbral de consumo anormal"
            value={draft.abnormalConsumptionThreshold} onChange={(v) => setField('abnormalConsumptionThreshold', v)} />
        </div>
        <SectionActions
          onSave={() => onSaveSetting('energy.config', draft, { label: 'Energía', sensitive: true })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('energy.config')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default EnergySettings;
