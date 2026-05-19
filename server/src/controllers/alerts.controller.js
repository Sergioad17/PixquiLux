import * as service from '../services/alerts.service.js';
import * as validator from '../validators/alerts.validator.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) { res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' }); }

export async function listAlerts(req, res) {
  try {
    const rows = await service.listAlerts(req.query || {});
    res.json(rows);
  } catch (error) { sendError(res, error); }
}

export async function getSummary(req, res) {
  try { res.json(await service.getAlertsSummary(req.query || {})); }
  catch (error) { sendError(res, error); }
}

export async function getAlertById(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const row = await service.getAlertById(id);
    if (!row) return res.status(404).json({ ok: false, error: 'Alerta no encontrada' });
    res.json(row);
  } catch (error) { sendError(res, error); }
}

export async function updateAlertStatus(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateStatusUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.updateAlertStatus(id, req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null })) });
  } catch (error) { sendError(res, error); }
}

export async function updateAlertSeverity(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateSeverityUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.updateAlertSeverity(id, req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null })) });
  } catch (error) { sendError(res, error); }
}

export async function createMaintenanceFromAlert(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateMaintenanceFromAlert(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.createMaintenanceFromAlert(id, req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null })) });
  } catch (error) { sendError(res, error); }
}

export async function createLightingFromAlert(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateLightingCommand(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.createLightingFromAlert(id, req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null })) });
  } catch (error) { sendError(res, error); }
}

export async function getAlertAudit(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    res.json(await service.getAlertAudit(id, req.query || {}));
  } catch (error) { sendError(res, error); }
}

export async function getCatalogs(_req, res) {
  try {
    res.json(await service.getCatalogs());
  } catch (error) { sendError(res, error); }
}

export async function simulateAlert(req, res) {
  try {
    const check = validator.validateSimulate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.simulateAlert(req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null })) });
  } catch (error) { sendError(res, error); }
}
