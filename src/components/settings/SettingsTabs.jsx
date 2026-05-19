import {
  Building2, Users, ShieldCheck, LogIn, Bell, TriangleAlert,
  BrainCircuit, Route, Zap, FlaskConical, Boxes, Lock, History
} from 'lucide-react';

export const SETTINGS_TABS = [
  { id: 'general', label: 'General', icon: Building2 },
  { id: 'users', label: 'Usuarios', icon: Users },
  { id: 'roles', label: 'Roles y permisos', icon: ShieldCheck },
  { id: 'auth', label: 'Inicio de sesión', icon: LogIn },
  { id: 'notifications', label: 'Notificaciones', icon: Bell },
  { id: 'alerts', label: 'Alertas', icon: TriangleAlert },
  { id: 'diagnostics', label: 'Diagnóstico inteligente', icon: BrainCircuit },
  { id: 'routes', label: 'Trayecto seguro', icon: Route },
  { id: 'energy', label: 'Energía', icon: Zap },
  { id: 'simulation', label: 'Simulación', icon: FlaskConical },
  { id: 'catalogs', label: 'Catálogos', icon: Boxes },
  { id: 'security', label: 'Seguridad', icon: Lock },
  { id: 'audit', label: 'Auditoría de configuración', icon: History }
];

function SettingsTabs({ active, onChange }) {
  return (
    <nav className="set-tabs" aria-label="Secciones de configuración">
      {SETTINGS_TABS.map((t) => {
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            type="button"
            className={`set-tab ${active === t.id ? 'is-active' : ''}`}
            onClick={() => onChange(t.id)}
          >
            <Icon size={16} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default SettingsTabs;
