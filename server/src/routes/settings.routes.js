import { Router } from 'express';
import * as ctrl from '../controllers/settings.controller.js';

const router = Router();

// Rutas específicas antes que /:key para evitar colisiones.
router.get('/audit', ctrl.getSettingsAudit);

router.get('/organization', ctrl.getOrganization);
router.put('/organization', ctrl.updateOrganization);

router.get('/users', ctrl.listUsers);
router.get('/users/:id', ctrl.getUserById);
router.put('/users/:id', ctrl.updateUser);
router.patch('/users/:id/status', ctrl.updateUserStatus);
router.put('/users/:id/roles', ctrl.updateUserRoles);

router.get('/roles', ctrl.listRoles);
router.get('/roles/matrix', ctrl.getPermissionMatrix);
router.put('/roles/:id/permissions', ctrl.updateRolePermissions);

router.get('/catalogs', ctrl.getCatalogs);
router.put('/catalogs/:catalog/:id', ctrl.updateCatalogItem);

router.post('/simulation/reset-demo', ctrl.resetDemo);
router.post('/simulation/clear-simulated-events', ctrl.clearSimulatedEvents);

router.get('/', ctrl.getSettings);
router.get('/:key', ctrl.getSettingByKey);
router.put('/:key', ctrl.updateSetting);

export default router;
