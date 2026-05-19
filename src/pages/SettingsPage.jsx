import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { settingsApi } from '../services/settingsApi.js';
import SettingsHeader from '../components/settings/SettingsHeader.jsx';
import SettingsTabs from '../components/settings/SettingsTabs.jsx';
import OrganizationSettings from '../components/settings/OrganizationSettings.jsx';
import UsersSettings from '../components/settings/UsersSettings.jsx';
import RolesSettings from '../components/settings/RolesSettings.jsx';
import AuthSettings from '../components/settings/AuthSettings.jsx';
import NotificationSettings from '../components/settings/NotificationSettings.jsx';
import AlertRulesSettings from '../components/settings/AlertRulesSettings.jsx';
import DiagnosticRulesSettings from '../components/settings/DiagnosticRulesSettings.jsx';
import RouteSettings from '../components/settings/RouteSettings.jsx';
import EnergySettings from '../components/settings/EnergySettings.jsx';
import SimulationSettings from '../components/settings/SimulationSettings.jsx';
import CatalogSettings from '../components/settings/CatalogSettings.jsx';
import SecuritySettings from '../components/settings/SecuritySettings.jsx';
import SettingsAuditModal from '../components/settings/SettingsAuditModal.jsx';
import SettingSaveModal from '../components/settings/SettingSaveModal.jsx';
import '../styles/Settings.css';

function SettingsPage() {
  const [active, setActive] = useState('general');
  const [settings, setSettings] = useState({});
  const [organization, setOrganization] = useState(null);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [auditKey, setAuditKey] = useState(null);   // string | null (modal abierto)
  const [pending, setPending] = useState(null);     // acción pendiente de confirmar

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, org, r] = await Promise.all([
        settingsApi.getSettings(),
        settingsApi.getOrganization().catch(() => null),
        settingsApi.getRoles().catch(() => ({ rows: [] }))
      ]);
      setSettings(s?.byKey || {});
      setOrganization(org);
      setRoles(r?.rows || []);
    } catch (e) {
      setError(e.message || 'No se pudo cargar la configuración.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (msg) => {
    setSuccess(msg);
    setError('');
    setTimeout(() => setSuccess(''), 4000);
  };

  const generalMode = settings?.['general.parameters']?.setting_value?.mode || 'simulacion';
  const readOnly = !!settings?.['security.config']?.setting_value?.readOnlyMode;
  const status = readOnly ? 'revision' : 'estable';

  // Solicitudes de guardado -> abren el modal de confirmación.
  const onSaveSetting = (key, value, meta = {}) =>
    setPending({ kind: 'setting', key, value, ...meta });
  const onSaveOrganization = (data, meta = {}) =>
    setPending({ kind: 'organization', value: data, label: meta.label || 'Organización', ...meta });
  const onResetDemo = () =>
    setPending({ kind: 'reset-demo', label: 'Restaurar datos demo', sensitive: true });
  const onClearSimulated = () =>
    setPending({ kind: 'clear-sim', label: 'Limpiar eventos simulados', sensitive: true });

  const [note, setNote] = useState('');

  const confirmPending = async () => {
    if (!pending) return;
    setSaving(true);
    setError('');
    try {
      if (pending.kind === 'setting') {
        await settingsApi.updateSetting(pending.key, { setting_value: pending.value, note });
      } else if (pending.kind === 'organization') {
        await settingsApi.updateOrganization(pending.value);
      } else if (pending.kind === 'reset-demo') {
        const r = await settingsApi.resetDemo();
        flash(`Datos demo restaurados (${r.reset_poles ?? 0} postes).`);
      } else if (pending.kind === 'clear-sim') {
        const r = await settingsApi.clearSimulatedEvents();
        flash(`Eventos simulados limpiados (${r.cleared_alerts ?? 0}).`);
      }
      if (pending.kind === 'setting' || pending.kind === 'organization') {
        flash(`"${pending.label}" guardado correctamente.`);
      }
      setPending(null);
      setNote('');
      await load();
    } catch (e) {
      setError(e.message || 'No se pudo completar la acción.');
    } finally {
      setSaving(false);
    }
  };

  const commonProps = useMemo(() => ({
    settings, roles, saving,
    onSaveSetting, onSaveOrganization,
    onViewAudit: (k) => setAuditKey(k || ''),
    onError: setError,
    onSaved: flash
  }), [settings, roles, saving]);

  const renderTab = () => {
    switch (active) {
      case 'general':
        return <OrganizationSettings {...commonProps} organization={organization} />;
      case 'users':
        return <UsersSettings onError={setError} onSaved={flash} />;
      case 'roles':
        return <RolesSettings onError={setError} onSaved={flash} />;
      case 'auth':
        return <AuthSettings {...commonProps} />;
      case 'notifications':
        return <NotificationSettings {...commonProps} />;
      case 'alerts':
        return <AlertRulesSettings {...commonProps} />;
      case 'diagnostics':
        return <DiagnosticRulesSettings {...commonProps} />;
      case 'routes':
        return <RouteSettings {...commonProps} />;
      case 'energy':
        return <EnergySettings {...commonProps} />;
      case 'simulation':
        return (
          <SimulationSettings
            {...commonProps}
            generalMode={generalMode}
            onResetDemo={onResetDemo}
            onClearSimulated={onClearSimulated}
          />
        );
      case 'catalogs':
        return <CatalogSettings onError={setError} onSaved={flash} />;
      case 'security':
        return <SecuritySettings {...commonProps} />;
      case 'audit':
        return (
          <div className="set-section">
            <div className="set-card">
              <div className="set-card-body">
                <p>Consulta los cambios realizados en la configuración del sistema.</p>
                <button type="button" className="set-btn primary"
                  onClick={() => setAuditKey('')}>
                  Abrir auditoría de configuración
                </button>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <section className="settings-page">
      <SettingsHeader
        status={status}
        onAudit={() => setAuditKey('')}
        onRefresh={load}
        refreshing={loading}
      />

      {error && (
        <div className="set-banner error">
          <AlertTriangle size={15} />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </div>
      )}
      {success && (
        <div className="set-banner ok">
          <CheckCircle2 size={15} />
          <span>{success}</span>
        </div>
      )}

      <div className="set-layout">
        <SettingsTabs active={active} onChange={setActive} />
        <div className="set-content">
          {loading
            ? <div className="set-card"><div className="set-card-body set-empty">Cargando configuración…</div></div>
            : renderTab()}
        </div>
      </div>

      {auditKey !== null && (
        <SettingsAuditModal filterKey={auditKey} onClose={() => setAuditKey(null)} />
      )}

      {pending && (
        <SettingSaveModal
          sectionLabel={pending.label || pending.key}
          sensitive={pending.sensitive}
          requireNote={pending.requireNote}
          note={note}
          onNoteChange={setNote}
          onConfirm={confirmPending}
          onClose={() => { setPending(null); setNote(''); }}
          saving={saving}
        />
      )}
    </section>
  );
}

export default SettingsPage;
