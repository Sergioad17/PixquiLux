import { Outlet } from 'react-router-dom';
import TopNav from './TopNav';

function MainLayout() {
  return (
    <div className="app-shell">
      <TopNav />
      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
