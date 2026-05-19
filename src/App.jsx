import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LightingMapPage from './pages/LightingMapPage';
import PolesPage from './pages/PolesPage';
import AlertsPage from './pages/AlertsPage';
import LogsPage from './pages/LogsPage';
import MaintenancePage from './pages/MaintenancePage';
import SettingsPage from './pages/SettingsPage';
import { isAuthenticated } from './utils/auth';

function ProtectedRoute() {
  return isAuthenticated() ? <MainLayout /> : <Navigate to="/login" replace />;
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="mapa-alumbrado" element={<LightingMapPage />} />
          <Route path="postes" element={<PolesPage />} />
          <Route path="alertas" element={<AlertsPage />} />
          <Route path="bitacora" element={<LogsPage />} />
          <Route path="mantenimiento" element={<MaintenancePage />} />
          <Route path="configuracion" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}

export default App;
