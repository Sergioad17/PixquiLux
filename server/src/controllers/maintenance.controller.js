import * as service from '../services/maintenance.service.js';
import * as validator from '../validators/maintenance.validator.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) {
  res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' });
}

function ctxFrom(req) {
  return { userId: req.user?.user_id || null, ipAddress: req.ip || null };
}

function idFrom(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) { send400(res, ['ID inválido']); return null; }
  return id;
}

export async function listReports(req, res) {
  try { res.json(await service.listReports(req.query || {})); }
  catch (error) { sendError(res, error); }
}

export async function getSummary(req, res) {
  try { res.json(await service.getSummary(req.query || {})); }
  catch (error) { sendError(res, error); }
}

export async function getCatalogs(_req, res) {
  try { res.json(await service.getCatalogs()); }
  catch (error) { sendError(res, error); }
}

export async function getById(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const row = await service.getReportById(id);
    if (!row) return res.status(404).json({ ok: false, error: 'Reporte no encontrado' });
    res.json(row);
  } catch (error) { sendError(res, error); }
}

export async function create(req, res) {
  try {
    const check = validator.validateCreate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.createReport(req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function update(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.updateReport(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function changeStatus(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateStatusChange(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.changeStatus(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function assign(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateAssign(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.assign(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function createWorkOrder(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateWorkOrder(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.createWorkOrder(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function updateWorkOrder(req, res) {
  try {
    const woId = Number(req.params.id);
    if (!Number.isFinite(woId) || woId <= 0) return send400(res, ['ID de orden inválido']);
    res.json({ ok: true, ...(await service.updateWorkOrder(woId, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function closeReport(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateClose(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.closeReport(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function cancelReport(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    const check = validator.validateCancel(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.cancelReport(id, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function getAudit(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    res.json(await service.getAudit(id, req.query || {}));
  } catch (error) { sendError(res, error); }
}

export async function getTimeline(req, res) {
  try {
    const id = idFrom(req, res); if (id === null) return;
    res.json(await service.getTimeline(id));
  } catch (error) { sendError(res, error); }
}

export async function createFromAlert(req, res) {
  try {
    const eventId = Number(req.params.eventId);
    if (!Number.isFinite(eventId) || eventId <= 0) return send400(res, ['eventId inválido']);
    const check = validator.validateFromAlert(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.createFromAlert(eventId, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}

export async function createFromDiagnostic(req, res) {
  try {
    const diagnosticId = Number(req.params.diagnosticId);
    if (!Number.isFinite(diagnosticId) || diagnosticId <= 0) return send400(res, ['diagnosticId inválido']);
    const check = validator.validateFromDiagnostic(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.createFromDiagnostic(diagnosticId, req.body || {}, ctxFrom(req))) });
  } catch (error) { sendError(res, error); }
}
