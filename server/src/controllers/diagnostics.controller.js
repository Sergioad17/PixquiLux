import * as engine from '../services/diagnosticEngine.service.js';
import { evaluateRisk, trainPredictiveModel, getPredictiveModelStatus } from '../services/predictiveRisk.service.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) { res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' }); }

function organizationIdFrom(req) {
  return Number(req.query.organization_id || req.body?.organization_id || 1);
}

export async function listDiagnostics(req, res) {
  try { res.json(await engine.listDiagnostics(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function getSummary(req, res) {
  try { res.json(await engine.getDiagnosticsSummary(organizationIdFrom(req))); }
  catch (e) { sendError(res, e); }
}

export async function runDiagnostics(req, res) {
  try {
    const organizationId = organizationIdFrom(req);
    if (!Number.isFinite(organizationId)) return send400(res, ['organization_id inválido']);
    const modelMode = req.body?.model_mode || 'rules_based';
    res.json({ ok: true, ...(await engine.runDiagnostics({ organizationId, modelMode })) });
  } catch (e) { sendError(res, e); }
}

export async function listByPole(req, res) {
  try { res.json(await engine.getDiagnosticsByPole(Number(req.params.poleId))); }
  catch (e) { sendError(res, e); }
}

export async function listByZone(req, res) {
  try { res.json(await engine.getDiagnosticsByZone(Number(req.params.zoneId))); }
  catch (e) { sendError(res, e); }
}

export async function listByEvent(req, res) {
  try { res.json(await engine.getDiagnosticsByEvent(Number(req.params.eventId))); }
  catch (e) { sendError(res, e); }
}

export async function getRouteImpact(req, res) {
  try { res.json(await engine.getRouteImpact(organizationIdFrom(req))); }
  catch (e) { sendError(res, e); }
}

export async function getMapImpact(req, res) {
  try { res.json(await engine.getMapImpact(organizationIdFrom(req))); }
  catch (e) { sendError(res, e); }
}

export async function updateStatus(req, res) {
  try {
    if (!req.body?.status) return send400(res, ['status es obligatorio']);
    res.json({ ok: true, diagnostic: await engine.updateDiagnosticStatus(Number(req.params.id), req.body, { userId: req.user?.user_id || null }) });
  } catch (e) { sendError(res, e); }
}

export async function applyRecommendation(req, res) {
  try {
    res.json({ ok: true, diagnostic: await engine.applyDiagnosticRecommendation(Number(req.params.id), req.body || {}, { userId: req.user?.user_id || null }) });
  } catch (e) { sendError(res, e); }
}

export async function getAudit(req, res) {
  try { res.json(await engine.getDiagnosticAuditTrail(Number(req.params.id), { limit: Number(req.query.limit) || 100 })); }
  catch (e) { sendError(res, e); }
}

export async function evaluatePredictiveRisk(req, res) {
  try {
    const context = req.body?.context || req.body || {};
    const modelMode = req.body?.model_mode || 'rules_based';
    res.json({ ok: true, prediction: await evaluateRisk(context, { modelMode }) });
  } catch (e) { sendError(res, e); }
}

export async function trainModel(req, res) {
  try {
    const samples = req.body?.samples || [];
    res.json({ ok: true, training: await trainPredictiveModel(samples) });
  } catch (e) { sendError(res, e); }
}

export async function modelStatus(_req, res) {
  try {
    res.json({ ok: true, status: await getPredictiveModelStatus() });
  } catch (e) { sendError(res, e); }
}
