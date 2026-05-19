import { useSettingDraft } from './useSettingDraft.js';
import {
  ToggleField, SelectField, NumberField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  engineActive: true, mode: 'rules_based', frequency: 'cada_15_min', avoidDuplicates24h: true,
  generators: {
    poleOff: true, lowLightRecurrent: true, abnormalConsumption: true, cameraObstructed: true,
    criticalZone: true, affectedRoute: true, energySaving: true, newPoleNeeded: true, basicToSmart: true
  },
  params: {
    alertsForCriticalZone: 5, faultsForRecurrentPole: 3, maxConsumptionBeforeDiagnostic: 500,
    routePenaltyCriticalZone: 40, routePenaltyPoleOff: 30, penaltyUnmonitoredZone: 25,
    riskPointsHelpButton: 50, riskPointsNightMovement: 20
  }
};

const GENERATORS = [
  ['poleOff', 'Poste apagado'],
  ['lowLightRecurrent', 'Baja iluminación recurrente'],
  ['abnormalConsumption', 'Consumo anormal'],
  ['cameraObstructed', 'Cámara obstruida'],
  ['criticalZone', 'Zona crítica'],
  ['affectedRoute', 'Ruta afectada'],
  ['energySaving', 'Ahorro energético'],
  ['newPoleNeeded', 'Necesidad de nuevo poste'],
  ['basicToSmart', 'Cambio de poste básico a inteligente']
];
const PARAMS = [
  ['alertsForCriticalZone', 'Alertas para marcar zona crítica'],
  ['faultsForRecurrentPole', 'Fallas para marcar poste recurrente'],
  ['maxConsumptionBeforeDiagnostic', 'Consumo máximo antes de diagnóstico'],
  ['routePenaltyCriticalZone', 'Penalización a rutas por zona crítica'],
  ['routePenaltyPoleOff', 'Penalización a rutas por poste apagado'],
  ['penaltyUnmonitoredZone', 'Penalización por zona no monitoreada'],
  ['riskPointsHelpButton', 'Puntos de riesgo por botón de ayuda'],
  ['riskPointsNightMovement', 'Puntos por movimiento brusco nocturno']
];

function DiagnosticRulesSettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'diagnostics.rules', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Motor de diagnóstico">
        <ToggleField label="Motor de diagnóstico activo" value={draft.engineActive}
          onChange={(v) => setField('engineActive', v)} />
        <div className="set-grid-2">
          <SelectField label="Modo" value={draft.mode} onChange={(v) => setField('mode', v)}
            options={[
              { value: 'rules_based', label: 'Basado en reglas' },
              { value: 'predictive_model', label: 'Modelo predictivo (futuro)' }
            ]} />
          <SelectField label="Frecuencia de análisis" value={draft.frequency}
            onChange={(v) => setField('frequency', v)}
            options={[
              { value: 'manual', label: 'Manual' },
              { value: 'cada_5_min', label: 'Cada 5 min' },
              { value: 'cada_15_min', label: 'Cada 15 min' },
              { value: 'cada_1_hora', label: 'Cada 1 hora' }
            ]} />
        </div>
        <ToggleField label="Evitar diagnósticos duplicados en últimas 24 horas"
          value={draft.avoidDuplicates24h} onChange={(v) => setField('avoidDuplicates24h', v)} />
      </SectionCard>

      <SectionCard title="Generadores de diagnóstico">
        {GENERATORS.map(([k, label]) => (
          <ToggleField key={k} label={`Generar diagnóstico por ${label.toLowerCase()}`}
            value={draft.generators?.[k]} onChange={(v) => setField(`generators.${k}`, v)} />
        ))}
      </SectionCard>

      <SectionCard title="Parámetros de riesgo">
        <div className="set-grid-2">
          {PARAMS.map(([k, label]) => (
            <NumberField key={k} label={label} value={draft.params?.[k]}
              onChange={(v) => setField(`params.${k}`, v)} />
          ))}
        </div>
        <SectionActions
          onSave={() => onSaveSetting('diagnostics.rules', draft,
            { label: 'Diagnóstico inteligente', sensitive: true })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('diagnostics.rules')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default DiagnosticRulesSettings;
