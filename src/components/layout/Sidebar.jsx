import { NavLink } from 'react-router-dom';
import { menuItems } from './menuItems';

function Sidebar({ isHidden }) {
  return (
    <aside className={`top-nav ${isHidden ? 'top-nav-hidden' : ''}`}>
      <div className="top-nav-inner">
        <div className="brand brand-compact">
          <span className="brand-mark">PL</span>
          <div>
            <h1>PixquiLux</h1>
            <p>Monitoreo urbano</p>
          </div>
        </div>

        <nav className="top-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  isActive ? 'menu-link menu-link-active' : 'menu-link'
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;
