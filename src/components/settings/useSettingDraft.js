import { useEffect, useMemo, useState, useCallback } from 'react';

/**
 * Maneja el borrador local de una clave de configuración.
 * - settings: mapa byKey devuelto por el backend.
 * - key: clave (p. ej. 'alerts.rules').
 * - defaults: valor por defecto si la clave aún no existe.
 *
 * Devuelve helpers para editar campos anidados sin mutar el estado del padre.
 */
export function useSettingDraft(settings, key, defaults = {}) {
  const serverValue = useMemo(
    () => settings?.[key]?.setting_value ?? defaults,
    [settings, key] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const [draft, setDraft] = useState(serverValue);

  useEffect(() => { setDraft(serverValue); }, [serverValue]);

  const setField = useCallback((path, value) => {
    setDraft((prev) => {
      const next = structuredClone(prev ?? {});
      const parts = String(path).split('.');
      let cur = next;
      for (let i = 0; i < parts.length - 1; i += 1) {
        if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = value;
      return next;
    });
  }, []);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(serverValue),
    [draft, serverValue]
  );

  const reset = useCallback(() => setDraft(defaults), [defaults]);
  const revert = useCallback(() => setDraft(serverValue), [serverValue]);

  return { draft, setField, setDraft, dirty, reset, revert, serverValue };
}
