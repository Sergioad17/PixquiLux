import * as service from '../services/logs.service.js';
import * as validator from '../validators/logs.validator.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) {
  res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' });
}

function clientIp(req) {
  return req.headers['x-forwarded-for']?.toString().split(',')[0].trim()
    || req.socket?.remoteAddress
    || null;
}

export async function listLogs(req, res) {
  try {
    const result = await service.listLogs(req.query || {});
    res.json(result);
  } catch (error) { sendError(res, error); }
}

export async function getLogsSummary(req, res) {
  try {
    res.json(await service.getLogsSummary(req.query || {}));
  } catch (error) { sendError(res, error); }
}

export async function getEntityTimeline(req, res) {
  try {
    const check = validator.validateTimelineQuery(req.query || {});
    if (!check.ok) return send400(res, check.errors);
    const rows = await service.getEntityTimeline({
      entity_type: req.query.entity_type,
      entity_id: Number(req.query.entity_id),
      limit: req.query.limit
    });
    res.json(rows);
  } catch (error) { sendError(res, error); }
}

export async function getLogById(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const row = await service.getLogById(id);
    if (!row) return res.status(404).json({ ok: false, error: 'Registro no encontrado' });
    res.json(row);
  } catch (error) { sendError(res, error); }
}

export async function createLog(req, res) {
  try {
    const check = validator.validateCreateLog(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    const row = await service.createManualLog(req.body || {}, {
      userId: req.user?.user_id || req.body?.user_id || null,
      ip: clientIp(req)
    });
    res.status(201).json({ ok: true, ...row });
  } catch (error) { sendError(res, error); }
}

export async function exportLogs(req, res) {
  try {
    const check = validator.validateExportQuery(req.query || {});
    if (!check.ok) return send400(res, check.errors);
    const rows = await service.exportLogs(req.query || {});
    if (check.format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="bitacora_${Date.now()}.json"`);
      return res.send(JSON.stringify(rows, null, 2));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bitacora_${Date.now()}.csv"`);
    return res.send(service.toCsv(rows));
  } catch (error) { sendError(res, error); }
}
