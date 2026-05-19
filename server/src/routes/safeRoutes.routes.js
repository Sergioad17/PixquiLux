import { Router } from 'express';
import * as ctrl from '../controllers/safeRoutes.controller.js';

const router = Router();

// Catálogos y grafo
router.get('/catalogs', ctrl.getCatalogs);
router.get('/nodes', ctrl.listNodes);
router.get('/edges', ctrl.listEdges);
router.post('/trusted-contacts', ctrl.createTrustedContact);

// Cálculo
router.post('/calculate', ctrl.calculate);

// Sesiones
router.post('/sessions', ctrl.startSession);
router.get('/sessions/:id', ctrl.getSession);
router.patch('/sessions/:id/location', ctrl.updateLocation);
router.post('/sessions/:id/check-in', ctrl.checkIn);
router.post('/sessions/:id/emergency', ctrl.emergency);
router.post('/sessions/:id/recalculate', ctrl.recalculate);
router.post('/sessions/:id/finish', ctrl.finish);
router.post('/sessions/:id/cancel', ctrl.cancel);
router.get('/sessions/:id/audit', ctrl.getAudit);

// Listados
router.get('/history', ctrl.getHistory);
router.get('/summary', ctrl.getSummary);

export default router;
