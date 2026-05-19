import { Router } from 'express';
import * as ctrl from '../controllers/logs.controller.js';

const router = Router();

// Rutas específicas antes que /:id para evitar colisiones
router.get('/summary', ctrl.getLogsSummary);
router.get('/timeline', ctrl.getEntityTimeline);
router.get('/export', ctrl.exportLogs);

router.get('/', ctrl.listLogs);
router.post('/', ctrl.createLog);

router.get('/:id', ctrl.getLogById);

export default router;
