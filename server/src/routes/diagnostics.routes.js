import { Router } from 'express';
import * as ctrl from '../controllers/diagnostics.controller.js';

const router = Router();

router.get('/', ctrl.listDiagnostics);
router.get('/summary', ctrl.getSummary);
router.post('/run', ctrl.runDiagnostics);
router.get('/pole/:poleId', ctrl.listByPole);
router.get('/zone/:zoneId', ctrl.listByZone);
router.get('/event/:eventId', ctrl.listByEvent);
router.get('/route-impact', ctrl.getRouteImpact);
router.get('/map-impact', ctrl.getMapImpact);
router.get('/model/status', ctrl.modelStatus);
router.post('/model/train', ctrl.trainModel);
router.patch('/:id/status', ctrl.updateStatus);
router.post('/:id/apply', ctrl.applyRecommendation);
router.get('/:id/audit', ctrl.getAudit);

export default router;
