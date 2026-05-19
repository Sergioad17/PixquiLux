import {
  Sun, Zap, Activity, AlertTriangle, HandHelping, PowerOff, RotateCcw,
  Cctv, Eye, EyeOff, Thermometer, Volume2, WifiOff, Lock, Loader2
} from 'lucide-react';

/**
 * Acciones rápidas del módulo Postes.
 *
 * Principios de diseño:
 *  1. Lista estática: TODOS los botones se renderizan SIEMPRE en el mismo
 *     orden. Nunca se añaden o quitan dinámicamente — sólo se deshabilitan.
 *     Esto evita que los botones "salten de lugar" al pulsarlos.
 *  2. Cada botón declara qué cambios producirá en el poste, vía `effect`.
 *     Ese texto aparece en el tooltip para que el usuario sepa con
 *     anticipación qué va a pasar y no se sorprenda.
 *  3. Cuando el poste está sin conexión: sólo "Activar conexión".
 *     Cuando el poste está apagado (failure/intensidad 0 pero en línea):
 *     sólo "Restaurar poste".
 *     En cualquier otro caso operativo se muestran las DOS secciones
 *     (generales + inteligentes). Las inteligentes se ven aun en postes
 *     sin cámara, pero deshabilitadas con un tooltip explicativo.
 *  4. Durante una acción en curso (pendingKey), todos los botones se
 *     deshabilitan y el que está corriendo muestra un spinner.
 *
 * Cada `key` corresponde EXACTAMENTE a un `simulation_type` definido en
 * server/src/services/poles.service.js → SIMULATION_MAP.
 */

const GENERAL_ACTIONS = [
  {
    key: 'restore_normal',
    label: 'Restaurar normal',
    icon: Sun,
    tone: 'primary',
    effect: 'Vuelve el poste a estado óptimo: activo, 70%, sin alertas.'
  },
  {
    key: 'energy_saving',
    label: 'Modo ahorro 30%',
    icon: Activity,
    tone: 'soft',
    effect: 'Baja la intensidad al 30% para reducir consumo.'
  },
  {
    key: 'motion_detected',
    label: 'Simular movimiento',
    icon: Activity,
    tone: 'soft',
    effect: 'Activa el sensor de movimiento y sube la luz al 70%.'
  },
  {
    key: 'low_illumination',
    label: 'Baja iluminación',
    icon: Sun,
    tone: 'warn',
    effect: 'Marca falla de baja iluminación (status low_light, 30%).'
  },
  {
    key: 'lamp_failure',
    label: 'Falla luminaria',
    icon: Zap,
    tone: 'danger',
    effect: 'Simula falla total: apaga la luminaria y abre mantenimiento.'
  },
  {
    key: 'offline',
    label: 'Marcar sin conexión',
    icon: PowerOff,
    tone: 'soft',
    effect: 'Pone el poste sin comunicación (apaga la luz y bloquea acciones).'
  },
  {
    key: 'help_button_pressed',
    label: 'Botón de ayuda',
    icon: HandHelping,
    tone: 'critical',
    effect: 'Genera alerta crítica de emergencia y sube la luz al 100%.'
  }
];

const SMART_ACTIONS = [
  {
    key: 'camera_obstructed',
    label: 'Cámara obstruida',
    icon: Cctv,
    tone: 'danger',
    effect: 'Reporta cámara obstruida y abre mantenimiento.'
  },
  {
    key: 'aggressive_motion',
    label: 'Movimiento brusco',
    icon: AlertTriangle,
    tone: 'critical',
    effect: 'Alerta por movimiento agresivo. Activa visión nocturna y térmica.'
  },
  {
    key: 'scream_detected',
    label: 'Grito / sonido anormal',
    icon: Volume2,
    tone: 'critical',
    effect: 'Alerta por sonido anormal detectado por el micrófono.'
  },
  {
    key: 'possible_weapon',
    label: 'Posible objeto peligroso',
    icon: AlertTriangle,
    tone: 'critical',
    effect: 'Alerta crítica con visión térmica activa.'
  },
  {
    key: 'night_vision_activated',
    label: 'Activar visión nocturna',
    icon: Eye,
    tone: 'soft',
    effect: 'Enciende la cámara con visión nocturna.'
  },
  {
    key: 'thermal_activated',
    label: 'Activar visión térmica',
    icon: Thermometer,
    tone: 'soft',
    effect: 'Enciende la cámara térmica del poste.'
  }
];

const TONE_FALLBACK = 'soft';

function ActionButton({ action, onAction, pendingKey }) {
  const Icon = action.icon;
  const isPending = pendingKey === action.key;
  const disabled = !!pendingKey || !!action.disabled;
  const tone = action.tone || TONE_FALLBACK;
  const title = action.disabledReason
    ? action.disabledReason
    : (action.effect ? `${action.label} — ${action.effect}` : action.label);

  return (
    <button
      type="button"
      className={`pole-quick-btn pole-quick-${tone}${isPending ? ' pole-quick-pending' : ''}`}
      disabled={disabled}
      onClick={() => onAction(action.key, action)}
      title={title}
    >
      {isPending
        ? <Loader2 size={14} strokeWidth={1.8} className="spin" />
        : <Icon size={14} strokeWidth={1.8} />}
      <span>{action.label}</span>
    </button>
  );
}

function ActionGroup({ title, actions, onAction, pendingKey }) {
  if (!actions.length) return null;
  return (
    <div className="pole-quick-group">
      <h5>{title}</h5>
      <div className="pole-quick-actions">
        {actions.map((action) => (
          <ActionButton
            key={action.key}
            action={action}
            onAction={onAction}
            pendingKey={pendingKey}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Para una acción "general", devuelve si está deshabilitada y por qué, dado
 * el estado actual del poste. La lista de botones permanece estable; sólo
 * cambia el `disabled`/`disabledReason`.
 */
function decorateGeneral(action, ctx) {
  const { status, intensity, motion } = ctx;

  if (action.key === 'restore_normal') {
    const alreadyNormal = status === 'active' && intensity === 70 && !motion
      && !ctx.thermal && !ctx.nightVision && Number(ctx.riskScore) <= 15;
    if (alreadyNormal) {
      return { disabled: true, disabledReason: 'El poste ya está en estado normal.' };
    }
  }
  if (action.key === 'energy_saving' && intensity <= 30) {
    return { disabled: true, disabledReason: 'La intensidad ya es igual o menor a 30%.' };
  }
  if (action.key === 'motion_detected' && motion) {
    return { disabled: true, disabledReason: 'El sensor de movimiento ya está activo.' };
  }
  if (action.key === 'low_illumination' && status === 'low_light') {
    return { disabled: true, disabledReason: 'El poste ya está en baja iluminación.' };
  }
  return { disabled: false };
}

/**
 * Misma lógica para acciones inteligentes. Si el poste NO tiene cámara,
 * todas quedan deshabilitadas con un mensaje claro.
 */
function decorateSmart(action, ctx) {
  if (!ctx.hasCamera) {
    return { disabled: true, disabledReason: 'Este poste no tiene cámara. Acción no disponible.' };
  }
  if (action.key === 'night_vision_activated' && ctx.nightVision) {
    return { disabled: true, disabledReason: 'La visión nocturna ya está activa.' };
  }
  if (action.key === 'thermal_activated' && ctx.thermal) {
    return { disabled: true, disabledReason: 'La visión térmica ya está activa.' };
  }
  return { disabled: false };
}

function PoleQuickActions({ pole, onAction, pendingKey = '' }) {
  if (!pole) return null;

  const status      = pole.status_code;
  const intensity   = Number(pole.light_intensity_percent ?? 0);
  // El estado lo decide el status_code primero. La intensidad sólo puede
  // forzar "apagado" cuando NO está activo (evitamos que un poste 'active'
  // momentáneamente en 0% se trate como apagado y bloquee las acciones).
  const isOffline   = status === 'offline' || pole.communication_online === false;
  const isFailure   = status === 'failure';
  const isOff       = isOffline || isFailure || (status !== 'active' && intensity <= 0);

  // -------- Caso bloqueado: sólo botón de recuperación --------
  if (isOff) {
    const isOfflineCase = isOffline;
    const recoveryLabel = isOfflineCase ? 'Activar conexión' : 'Restaurar poste';
    const NoticeIcon    = isOfflineCase ? WifiOff : Lock;
    const noticeText    = isOfflineCase
      ? 'El poste está sin conexión. Activa la conexión para volver a operarlo. Las demás acciones se habilitarán automáticamente.'
      : 'El poste está apagado. Restaura su operación para usar las acciones rápidas.';

    return (
      <div className="pole-quick-stack">
        <div className="pole-quick-notice">
          <NoticeIcon size={14} />
          <span>{noticeText}</span>
        </div>
        <ActionGroup
          title="Acciones generales"
          actions={[{
            key: 'restore_normal',
            label: recoveryLabel,
            icon: RotateCcw,
            tone: 'ok',
            effect: 'Restablece comunicación e intensidad estándar (70%).'
          }]}
          onAction={onAction}
          pendingKey={pendingKey}
        />
      </div>
    );
  }

  // -------- Caso operativo: lista completa con disabled selectivo --------
  const ctx = {
    status,
    intensity,
    motion: !!pole.motion_detected,
    thermal: !!pole.thermal_active,
    nightVision: !!pole.night_vision_active,
    riskScore: pole.risk_score ?? 0,
    hasCamera: !!pole.has_camera
  };

  const generalActions = GENERAL_ACTIONS.map((a) => ({ ...a, ...decorateGeneral(a, ctx) }));
  const smartActions   = SMART_ACTIONS.map((a) => ({ ...a, ...decorateSmart(a, ctx) }));

  return (
    <div className="pole-quick-stack">
      <ActionGroup
        title="Acciones generales"
        actions={generalActions}
        onAction={onAction}
        pendingKey={pendingKey}
      />
      <ActionGroup
        title="Acciones inteligentes"
        actions={smartActions}
        onAction={onAction}
        pendingKey={pendingKey}
      />
      {!ctx.hasCamera && (
        <p className="pole-quick-hint">
          Las acciones inteligentes requieren un poste con cámara. Aparecen aquí solo como referencia.
        </p>
      )}
    </div>
  );
}

export default PoleQuickActions;
