import * as service from '../services/poles.service.js';
import * as validator from '../validators/poles.validator.js';
import { pool } from '../db/pool.js';

function send400(res, errors) {
  res.status(400).json({ ok: false, errors });
}

function sendError(res, error) {
  const status = error?.statusCode || 500;
  res.status(status).json({ ok: false, error: error.message || 'Error interno' });
}

function parseFilters(req) {
  const q = req.query || {};
  return {
    search: q.search?.trim() || null,
    type: q.type || null,
    status: q.status || null,
    zone_id: q.zone_id ? Number(q.zone_id) : null,
    risk: q.risk || null,
    organization_id: q.organization_id ? Number(q.organization_id) : null,
    include_disabled: q.include_disabled === 'true' || q.include_disabled === '1'
  };
}

export async function listPoles(req, res) {
  try {
    const filters = parseFilters(req);
    const rows = await service.listPoles(filters);
    res.json(rows);
  } catch (error) {
    sendError(res, error);
  }
}

export async function getPole(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const pole = await service.getPoleById(id);
    if (!pole) return res.status(404).json({ ok: false, error: 'Poste no encontrado' });
    res.json(pole);
  } catch (error) {
    sendError(res, error);
  }
}

export async function createPole(req, res) {
  try {
    const check = validator.validateCreatePole(req.body);
    if (!check.ok) return send400(res, check.errors);

    // Determinar si es smart por el modelo
    const modelRow = await pool.query(
      `SELECT has_camera FROM pole_models WHERE pole_model_id = $1`,
      [req.body.pole_model_id]
    );
    const isSmart = !!modelRow.rows[0]?.has_camera;

    const devCheck = validator.validateDevicesForModel(req.body.devices, { isSmart });
    if (!devCheck.ok) return send400(res, devCheck.errors);

    const result = await service.createPole(req.body, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.status(201).json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function updatePole(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);

    const check = validator.validateUpdatePole(req.body);
    if (!check.ok) return send400(res, check.errors);

    const result = await service.updatePole(id, req.body, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function updateStatus(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    if (!req.body?.status_code && !req.body?.pole_status_id) {
      return send400(res, ['status_code o pole_status_id es obligatorio']);
    }
    const result = await service.updatePoleStatus(id, req.body, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function updateCurrentState(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const result = await service.updateCurrentState(id, req.body || {}, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function deletePole(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);

    const reason = req.body?.reason ?? req.query?.reason ?? '';
    const check = validator.validateDelete({ reason });
    if (!check.ok) return send400(res, check.errors);

    const result = await service.softDeletePole(id, { reason }, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function getEvents(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const rows = await service.getPoleEvents(id, { limit: Number(req.query.limit) || 50 });
    res.json(rows);
  } catch (error) {
    sendError(res, error);
  }
}

export async function getMaintenance(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const rows = await service.getPoleMaintenance(id, { limit: Number(req.query.limit) || 50 });
    res.json(rows);
  } catch (error) {
    sendError(res, error);
  }
}

export async function createMaintenance(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    if (!req.body?.title || String(req.body.title).trim() === '') {
      return send400(res, ['title es obligatorio']);
    }
    const result = await service.createMaintenanceReport(id, req.body, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.status(201).json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function getTelemetry(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const rows = await service.getPoleTelemetry(id, { limit: Number(req.query.limit) || 60 });
    res.json(rows);
  } catch (error) {
    sendError(res, error);
  }
}

export async function getAudit(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);
    const rows = await service.getPoleAudit(id, {
      limit: Number(req.query.limit) || 100,
      action: req.query.action || null,
      from: req.query.from || null,
      to: req.query.to || null
    });
    res.json(rows);
  } catch (error) {
    sendError(res, error);
  }
}

export async function simulate(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return send400(res, ['ID inválido']);

    const poleRow = await pool.query(
      `SELECT pm.has_camera FROM poles p
         JOIN pole_models pm ON pm.pole_model_id = p.pole_model_id
        WHERE p.pole_id = $1`,
      [id]
    );
    const isSmart = !!poleRow.rows[0]?.has_camera;

    const check = validator.validateSimulation(req.body, { isSmartPole: isSmart });
    if (!check.ok) return send400(res, check.errors);

    const result = await service.simulatePoleEvent(id, req.body, { userId: req.user?.user_id || null, ipAddress: req.ip || null });
    res.json({ ok: true, ...result });
  } catch (error) {
    sendError(res, error);
  }
}

export async function getCatalogs(_req, res) {
  try {
    const catalogs = await service.getCatalogs();
    res.json(catalogs);
  } catch (error) {
    sendError(res, error);
  }
}
