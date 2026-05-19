import { useSettingDraft } from './useSettingDraft.js';
import {
  ToggleField, SelectField, NumberField, SectionCard, SectionActions
} from './SettingsField.jsx';

const DEFAULTS = {
  enabled: true, useDijkstraRiskPenalty: true, defaultPreference: 'balanceada',
  avoidUnmonitoredByDefault: true, onlyActivePolesByDefault: true, trustedContactByDefault: true,
  delayMarginPercent: 20, delayMarginMinutes: 10, maxOutOfRouteMeters: 50,
  maxNearestSafePoleMeters: 120, penaltyPoleOff: 30, penaltyLowLight: 15,
  penaltyActiveAlert: 25, penaltyCriticalAlert: 50, penaltyUnmonitoredZone: 25,
  bonusSmartPoleActive: 10
};

const PARAMS = [
  ['delayMarginPercent', 'Margen de retraso (%)'],
  ['delayMarginMinutes', 'Margen de retraso (minutos)'],
  ['maxOutOfRouteMeters', 'Distancia máx. para salida de ruta (m)'],
  ['maxNearestSafePoleMeters', 'Distancia máx. a poste seguro cercano (m)'],
  ['penaltyPoleOff', 'Penalización por poste apagado'],
  ['penaltyLowLight', 'Penalización por baja iluminación'],
  ['penaltyActiveAlert', 'Penalización por alerta activa'],
  ['penaltyCriticalAlert', 'Penalización por alerta crítica'],
  ['penaltyUnmonitoredZone', 'Penalización por zona no monitoreada'],
  ['bonusSmartPoleActive', 'Bonificación por poste inteligente activo']
];

function RouteSettings({ settings, onSaveSetting, saving, onViewAudit }) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'routes.config', DEFAULTS);

  return (
    <div className="set-section">
      <SectionCard title="Opciones de trayecto seguro">
        <ToggleField label="Activar trayectos seguros" value={draft.enabled}
          onChange={(v) => setField('enabled', v)} />
        <ToggleField label="Usar Dijkstra con penalización por riesgo"
          value={draft.useDijkstraRiskPenalty} onChange={(v) => setField('useDijkstraRiskPenalty', v)} />
        <SelectField label="Preferencia por defecto" value={draft.defaultPreference}
          onChange={(v) => setField('defaultPreference', v)}
          options={[
            { value: 'mas_segura', label: 'Más segura' },
            { value: 'mas_corta', label: 'Más corta' },
            { value: 'balanceada', label: 'Balanceada' }
          ]} />
        <ToggleField label="Evitar zonas no monitoreadas por defecto"
          value={draft.avoidUnmonitoredByDefault} onChange={(v) => setField('avoidUnmonitoredByDefault', v)} />
        <ToggleField label="Usar solo postes activos por defecto"
          value={draft.onlyActivePolesByDefault} onChange={(v) => setField('onlyActivePolesByDefault', v)} />
        <ToggleField label="Activar contacto de confianza por defecto"
          value={draft.trustedContactByDefault} onChange={(v) => setField('trustedContactByDefault', v)} />
      </SectionCard>

      <SectionCard title="Parámetros y penalizaciones">
        <div className="set-grid-2">
          {PARAMS.map(([k, label]) => (
            <NumberField key={k} label={label} value={draft[k]}
              onChange={(v) => setField(k, v)} />
          ))}
        </div>
        <SectionActions
          onSave={() => onSaveSetting('routes.config', draft, { label: 'Trayecto seguro' })}
          onReset={reset} dirty={dirty} saving={saving} />
        <button type="button" className="set-link" onClick={() => onViewAudit('routes.config')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default RouteSettings;
