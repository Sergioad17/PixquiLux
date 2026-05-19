import { Router } from 'express';
import * as ctrl from '../controllers/poles.controller.js';

const router = Router();

router.get('/catalogs', ctrl.getCatalogs);

router.get('/', ctrl.listPoles);
router.post('/', ctrl.createPole);

router.get('/:id', ctrl.getPole);
router.put('/:id', ctrl.updatePole);
router.delete('/:id', ctrl.deletePole);

router.patch('/:id/status', ctrl.updateStatus);
router.patch('/:id/current-state', ctrl.updateCurrentState);

router.get('/:id/events', ctrl.getEvents);
router.get('/:id/maintenance', ctrl.getMaintenance);
router.post('/:id/maintenance', ctrl.createMaintenance);
router.get('/:id/telemetry', ctrl.getTelemetry);
router.get('/:id/audit', ctrl.getAudit);

router.post('/:id/simulate', ctrl.simulate);

export default router;
