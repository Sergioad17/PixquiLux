import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Lightbulb, LogOut, Menu, X } from 'lucide-react';
import { menuItems } from './menuItems';
import { logout } from '../../utils/auth';

function TopNav() {
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="app-navbar">
      <div className="app-navbar-inner">
        <div className="navbar-brand">
          <span className="navbar-brand-mark">
            <Lightbulb size={18} strokeWidth={2} />
          </span>
          <span className="navbar-brand-name">PixquiLux</span>
        </div>

        <nav className="navbar-pill" aria-label="Navegación principal">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              title={item.label}
              className={({ isActive }) =>
                isActive ? 'navbar-pill-link navbar-pill-link-active' : 'navbar-pill-link'
              }
            >
              {item.shortLabel}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className="navbar-cta"
            onClick={handleLogout}
            title="Cerrar sesión"
          >
            <LogOut size={15} />
            <span>Salir</span>
          </button>

          <button
            type="button"
            className="navbar-burger"
            onClick={() => setIsMobileOpen((p) => !p)}
            aria-label={isMobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {isMobileOpen && (
        <div className="navbar-mobile">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                className={({ isActive }) =>
                  isActive ? 'navbar-mobile-link navbar-mobile-link-active' : 'navbar-mobile-link'
                }
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      )}
    </header>
  );
}

export default TopNav;
