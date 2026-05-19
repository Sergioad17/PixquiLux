import { Router } from 'express';
import * as ctrl from '../controllers/alerts.controller.js';

const router = Router();

router.get('/catalogs', ctrl.getCatalogs);
router.get('/summary', ctrl.getSummary);
router.get('/', ctrl.listAlerts);
router.post('/simulate', ctrl.simulateAlert);

router.get('/:id', ctrl.getAlertById);
router.patch('/:id/status', ctrl.updateAlertStatus);
router.patch('/:id/severity', ctrl.updateAlertSeverity);
router.post('/:id/maintenance', ctrl.createMaintenanceFromAlert);
router.post('/:id/lighting-command', ctrl.createLightingFromAlert);
router.get('/:id/audit', ctrl.getAlertAudit);

export default router;
