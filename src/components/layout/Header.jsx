import { useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { logout } from '../../utils/auth';

function Header({ isNavHidden, onToggleNav }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
        <button
          type="button"
          className="nav-visibility-btn"
          aria-label={isNavHidden ? 'Mostrar navegación' : 'Ocultar navegación'}
          onClick={onToggleNav}
          title={isNavHidden ? 'Mostrar navegación' : 'Ocultar navegación'}
          style={{
            background: isNavHidden ? 'var(--light-yellow)' : 'var(--surface)',
            color: isNavHidden ? 'var(--base-blue)' : 'var(--text)',
            borderColor: isNavHidden ? 'var(--light-yellow)' : 'var(--line)',
          }}
        >
          <Menu size={20} />
        </button>
        <div>
          <h2>Centro de Control</h2>
          <p>Operación en tiempo real</p>
        </div>
      </div>
      <button type="button" className="ghost-button" onClick={handleLogout}>
        <LogOut size={16} />
        Salir
      </button>
    </header>
  );
}

export default Header;
