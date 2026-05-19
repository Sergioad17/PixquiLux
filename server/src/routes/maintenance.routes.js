import { Router } from 'express';
import * as ctrl from '../controllers/maintenance.controller.js';

const router = Router();

router.get('/catalogs', ctrl.getCatalogs);
router.get('/summary',  ctrl.getSummary);
router.get('/',         ctrl.listReports);
router.post('/',        ctrl.create);

router.post('/from-alert/:eventId',           ctrl.createFromAlert);
router.post('/from-diagnostic/:diagnosticId', ctrl.createFromDiagnostic);

router.put('/work-orders/:id', ctrl.updateWorkOrder);

router.get('/:id',                 ctrl.getById);
router.put('/:id',                 ctrl.update);
router.patch('/:id/status',        ctrl.changeStatus);
router.patch('/:id/assign',        ctrl.assign);
router.post('/:id/work-order',     ctrl.createWorkOrder);
router.post('/:id/close',          ctrl.closeReport);
router.post('/:id/cancel',         ctrl.cancelReport);
router.get('/:id/audit',           ctrl.getAudit);
router.get('/:id/timeline',        ctrl.getTimeline);

export default router;
