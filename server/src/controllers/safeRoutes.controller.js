import * as service from '../services/safeRoutes.service.js';
import * as validator from '../validators/safeRoutes.validator.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) {
  res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' });
}

export async function getCatalogs(_req, res) {
  try { res.json(await service.getCatalogs()); }
  catch (e) { sendError(res, e); }
}

export async function createTrustedContact(req, res) {
  try {
    const body = req.body || {};
    const errors = [];
    if (!body.user_id) errors.push('user_id es obligatorio.');
    if (!body.contact_name || !String(body.contact_name).trim()) errors.push('contact_name es obligatorio.');
    if (!body.phone && !body.email) errors.push('Debe indicar al menos teléfono o correo.');
    if (errors.length) return send400(res, errors);
    res.status(201).json({ ok: true, contact: await service.createTrustedContact(body) });
  } catch (e) { sendError(res, e); }
}

export async function listNodes(req, res) {
  try {
    const orgId = req.query.organization_id ? Number(req.query.organization_id) : null;
    res.json(await service.listNodes(orgId));
  } catch (e) { sendError(res, e); }
}

export async function listEdges(req, res) {
  try {
    const orgId = req.query.organization_id ? Number(req.query.organization_id) : null;
    res.json(await service.listEdges(orgId));
  } catch (e) { sendError(res, e); }
}

export async function calculate(req, res) {
  try {
    const check = validator.validateCalculate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json(await service.calculateRoute(req.body, { userId: req.user?.user_id || null }));
  } catch (e) { sendError(res, e); }
}

export async function startSession(req, res) {
  try {
    const check = validator.validateStartSession(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.status(201).json({ ok: true, ...(await service.startSession(req.body, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function getSession(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const data = await service.getSession(id);
    if (!data) return res.status(404).json({ ok: false, error: 'Sesión no encontrada.' });
    res.json(data);
  } catch (e) { sendError(res, e); }
}

export async function updateLocation(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateLocationUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.updateLocation(id, req.body, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function checkIn(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateCheckIn(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.checkIn(id, req.body, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function emergency(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    res.json({ ok: true, ...(await service.emergency(id, req.body || {}, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function recalculate(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    res.json(await service.recalculate(id, req.body || {}, { userId: req.user?.user_id || null }));
  } catch (e) { sendError(res, e); }
}

export async function finish(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    res.json({ ok: true, ...(await service.finish(id, req.body || {}, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function cancel(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const check = validator.validateCancel(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await service.cancel(id, req.body || {}, { userId: req.user?.user_id || null })) });
  } catch (e) { sendError(res, e); }
}

export async function getAudit(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    res.json(await service.getAudit(id, { limit: Number(req.query.limit) || 200 }));
  } catch (e) { sendError(res, e); }
}

export async function getHistory(req, res) {
  try { res.json(await service.getHistory(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function getSummary(req, res) {
  try { res.json(await service.getSummary(req.query || {})); }
  catch (e) { sendError(res, e); }
}
