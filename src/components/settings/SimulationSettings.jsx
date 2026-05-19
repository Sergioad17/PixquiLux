import { useSettingDraft } from './useSettingDraft.js';
import { ToggleField, SectionCard, SectionActions } from './SettingsField.jsx';

const DEFAULTS = {
  active: true,
  allow: {
    poleFault: true, helpButton: true, cameraObstructed: true, roughMovement: true,
    scream: true, dangerousObject: true, outOfRoute: true, unmonitoredZone: true, energySaving: true
  }
};

const ALLOW = [
  ['poleFault', 'Simular fallas de poste'],
  ['helpButton', 'Simular botón de ayuda'],
  ['cameraObstructed', 'Simular cámara obstruida'],
  ['roughMovement', 'Simular movimiento brusco'],
  ['scream', 'Simular grito'],
  ['dangerousObject', 'Simular posible objeto peligroso'],
  ['outOfRoute', 'Simular salida de ruta'],
  ['unmonitoredZone', 'Simular zona no monitoreada'],
  ['energySaving', 'Simular ahorro energético']
];

function SimulationSettings({
  settings, generalMode, onSaveSetting, onResetDemo, onClearSimulated, saving, onViewAudit
}) {
  const { draft, setField, dirty, reset } = useSettingDraft(settings, 'simulation.config', DEFAULTS);
  const isProduction = generalMode === 'produccion';

  return (
    <div className="set-section">
      {isProduction && (
        <div className="set-warn">
          El sistema está en modo <strong>producción</strong>: las opciones de limpieza están bloqueadas.
        </div>
      )}

      <SectionCard title="Modo simulación">
        <ToggleField label="Modo simulación activo" value={draft.active}
          onChange={(v) => setField('active', v)} />
      </SectionCard>

      <SectionCard title="Eventos simulables">
        {ALLOW.map(([k, label]) => (
          <ToggleField key={k} label={label} value={draft.allow?.[k]}
            onChange={(v) => setField(`allow.${k}`, v)} />
        ))}
        <SectionActions
          onSave={() => onSaveSetting('simulation.config', draft, { label: 'Simulación' })}
          onReset={reset} dirty={dirty} saving={saving} />
      </SectionCard>

      <SectionCard title="Limpieza (solo entornos de prueba)"
        description="Los eventos simulados se marcan con source = simulation. En producción no se permite limpiar la bitácora real.">
        <div className="set-section-actions">
          <button type="button" className="set-btn ghost" disabled={isProduction || saving}
            onClick={onClearSimulated}>
            Limpiar eventos simulados
          </button>
          <button type="button" className="set-btn warn" disabled={isProduction || saving}
            onClick={onResetDemo}>
            Restaurar postes simulados / datos demo
          </button>
        </div>
        <button type="button" className="set-link" onClick={() => onViewAudit('simulation.config')}>
          Ver trazabilidad de cambios
        </button>
      </SectionCard>
    </div>
  );
}

export default SimulationSettings;
