/**
 * Catálogo de permisos por módulo y matriz base por rol.
 *
 * Los permisos efectivos = matriz base ∪ overrides guardados en
 * system_settings (clave 'roles.permissions'). El apartado Configuración
 * solo edita los overrides; la matriz base sirve de respaldo seguro.
 */

// Definición de permisos agrupados por módulo (para PermissionMatrix).
export const PERMISSION_GROUPS = [
  { module: 'inicio', label: 'Inicio', permissions: [
    { code: 'inicio.ver_resumen', label: 'Ver resumen' }
  ]},
  { module: 'mapa', label: 'Mapa', permissions: [
    { code: 'mapa.ver', label: 'Ver mapa' },
    { code: 'mapa.simular', label: 'Simular eventos' },
    { code: 'mapa.crear_reporte', label: 'Crear reportes desde mapa' }
  ]},
  { module: 'postes', label: 'Postes', permissions: [
    { code: 'postes.ver', label: 'Ver postes' },
    { code: 'postes.registrar', label: 'Registrar postes' },
    { code: 'postes.editar', label: 'Editar postes' },
    { code: 'postes.baja', label: 'Dar de baja postes' },
    { code: 'postes.simular', label: 'Simular eventos' },
    { code: 'postes.trazabilidad', label: 'Ver trazabilidad' }
  ]},
  { module: 'alertas', label: 'Alertas', permissions: [
    { code: 'alertas.ver', label: 'Ver alertas' },
    { code: 'alertas.reconocer', label: 'Reconocer alertas' },
    { code: 'alertas.cambiar_estado', label: 'Cambiar estado' },
    { code: 'alertas.resolver', label: 'Resolver alertas' },
    { code: 'alertas.crear_mantenimiento', label: 'Crear mantenimiento desde alerta' }
  ]},
  { module: 'trayecto_seguro', label: 'Trayecto seguro', permissions: [
    { code: 'rutas.crear', label: 'Crear trayecto' },
    { code: 'rutas.historial', label: 'Ver historial' },
    { code: 'rutas.trazabilidad', label: 'Ver trazabilidad' },
    { code: 'rutas.emergencia', label: 'Activar emergencia' }
  ]},
  { module: 'diagnostico', label: 'Diagnóstico', permissions: [
    { code: 'diagnostico.ver', label: 'Ver diagnósticos' },
    { code: 'diagnostico.generar', label: 'Generar diagnósticos' },
    { code: 'diagnostico.aplicar', label: 'Aplicar recomendaciones' },
    { code: 'diagnostico.descartar', label: 'Descartar diagnósticos' }
  ]},
  { module: 'mantenimiento', label: 'Mantenimiento', permissions: [
    { code: 'mantenimiento.ver', label: 'Ver reportes' },
    { code: 'mantenimiento.crear', label: 'Crear reportes' },
    { code: 'mantenimiento.asignar', label: 'Asignar responsables' },
    { code: 'mantenimiento.cambiar_estado', label: 'Cambiar estados' },
    { code: 'mantenimiento.cerrar', label: 'Cerrar reportes' }
  ]},
  { module: 'bitacora', label: 'Bitácora', permissions: [
    { code: 'bitacora.ver', label: 'Ver bitácora' },
    { code: 'bitacora.exportar', label: 'Exportar registros' },
    { code: 'bitacora.detalle', label: 'Ver detalle técnico' }
  ]},
  { module: 'configuracion', label: 'Configuración', permissions: [
    { code: 'configuracion.ver', label: 'Ver configuración' },
    { code: 'configuracion.editar', label: 'Editar configuración' },
    { code: 'configuracion.usuarios', label: 'Administrar usuarios' },
    { code: 'configuracion.roles', label: 'Administrar roles' }
  ]}
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.code));

// Matriz base por código de rol (alineada con la tabla roles del esquema).
const BASE_MATRIX = {
  admin: new Set(ALL_PERMISSIONS),
  operator: new Set([
    'inicio.ver_resumen', 'mapa.ver', 'mapa.simular', 'mapa.crear_reporte',
    'postes.ver', 'postes.simular', 'postes.trazabilidad',
    'alertas.ver', 'alertas.reconocer', 'alertas.cambiar_estado', 'alertas.resolver', 'alertas.crear_mantenimiento',
    'rutas.crear', 'rutas.historial', 'rutas.trazabilidad', 'rutas.emergencia',
    'diagnostico.ver', 'diagnostico.generar',
    'mantenimiento.ver', 'mantenimiento.crear',
    'bitacora.ver', 'bitacora.detalle',
    'configuracion.ver'
  ]),
  technician: new Set([
    'inicio.ver_resumen', 'mapa.ver',
    'postes.ver', 'postes.editar', 'postes.trazabilidad',
    'alertas.ver', 'alertas.crear_mantenimiento',
    'diagnostico.ver', 'diagnostico.aplicar',
    'mantenimiento.ver', 'mantenimiento.crear', 'mantenimiento.asignar',
    'mantenimiento.cambiar_estado', 'mantenimiento.cerrar',
    'bitacora.ver', 'bitacora.detalle'
  ]),
  citizen: new Set([
    'inicio.ver_resumen', 'mapa.ver',
    'rutas.crear', 'rutas.historial', 'rutas.emergencia'
  ])
};

/**
 * Devuelve la matriz base como objeto plano { roleCode: { permCode: bool } }.
 */
export function getBaseMatrix() {
  const out = {};
  for (const roleCode of Object.keys(BASE_MATRIX)) {
    out[roleCode] = {};
    for (const perm of ALL_PERMISSIONS) {
      out[roleCode][perm] = BASE_MATRIX[roleCode].has(perm);
    }
  }
  return out;
}

/**
 * Mezcla la matriz base con los overrides guardados en system_settings.
 * overrides: { roleCode: { permCode: bool } }
 */
export function mergeMatrix(overrides = {}) {
  const base = getBaseMatrix();
  for (const roleCode of Object.keys(overrides || {})) {
    if (!base[roleCode]) base[roleCode] = {};
    for (const [perm, value] of Object.entries(overrides[roleCode] || {})) {
      if (ALL_PERMISSIONS.includes(perm)) base[roleCode][perm] = !!value;
    }
  }
  return base;
}

/**
 * ¿El rol tiene el permiso indicado considerando overrides?
 */
export function hasPermission(roleCode, permissionCode, overrides = {}) {
  const matrix = mergeMatrix(overrides);
  return !!matrix?.[roleCode]?.[permissionCode];
}

/**
 * Calcula solo los overrides que difieren de la matriz base, para no
 * persistir ruido. Devuelve { roleCode: { permCode: bool } }.
 */
export function diffFromBase(fullMatrix = {}) {
  const base = getBaseMatrix();
  const diff = {};
  for (const roleCode of Object.keys(fullMatrix)) {
    for (const [perm, value] of Object.entries(fullMatrix[roleCode] || {})) {
      if (!ALL_PERMISSIONS.includes(perm)) continue;
      const baseVal = !!base?.[roleCode]?.[perm];
      if (!!value !== baseVal) {
        if (!diff[roleCode]) diff[roleCode] = {};
        diff[roleCode][perm] = !!value;
      }
    }
  }
  return diff;
}
