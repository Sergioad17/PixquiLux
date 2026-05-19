import { Home, MapPinned, Lamp, TriangleAlert, NotebookText, Wrench, Settings } from 'lucide-react';

export const menuItems = [
  { label: 'Inicio', shortLabel: 'Inicio', path: '/dashboard', icon: Home },
  { label: 'Mapa de alumbrado', shortLabel: 'Mapa', path: '/mapa-alumbrado', icon: MapPinned },
  { label: 'Postes', shortLabel: 'Postes', path: '/postes', icon: Lamp },
  { label: 'Alertas', shortLabel: 'Alertas', path: '/alertas', icon: TriangleAlert },
  { label: 'Bitácora', shortLabel: 'Bitácora', path: '/bitacora', icon: NotebookText },
  { label: 'Mantenimiento', shortLabel: 'Mantenimiento', path: '/mantenimiento', icon: Wrench },
  { label: 'Configuración', shortLabel: 'Configuración', path: '/configuracion', icon: Settings }
];
