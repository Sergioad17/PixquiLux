import * as settings from '../services/settings.service.js';
import * as usersSvc from '../services/usersSettings.service.js';
import * as rolesSvc from '../services/rolesSettings.service.js';
import * as catalogSvc from '../services/catalogSettings.service.js';
import * as validator from '../validators/settings.validator.js';

function send400(res, errors) { res.status(400).json({ ok: false, errors }); }
function sendError(res, error) {
  res.status(error?.statusCode || 500).json({ ok: false, error: error.message || 'Error interno' });
}
function ctxFrom(req) {
  return {
    userId: req.user?.user_id || Number(req.headers['x-user-id']) || null,
    ipAddress: req.ip || null
  };
}

// ---------- Configuración general ----------

export async function getSettings(req, res) {
  try { res.json(await settings.getSettings(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function getSettingByKey(req, res) {
  try {
    const row = await settings.getSettingByKey(req.params.key, req.query || {});
    if (!row) return res.status(404).json({ ok: false, error: 'Configuración no encontrada' });
    res.json(row);
  } catch (e) { sendError(res, e); }
}

export async function updateSetting(req, res) {
  try {
    const check = validator.validateUpdateSetting(req.params.key, req.body || {});
    if (!check.ok) return send400(res, check.errors);
    const row = await settings.updateSetting(req.params.key, req.body || {}, ctxFrom(req));
    res.json({ ok: true, ...row });
  } catch (e) { sendError(res, e); }
}

export async function getSettingsAudit(req, res) {
  try { res.json(await settings.getSettingsAudit(req.query || {})); }
  catch (e) { sendError(res, e); }
}

// ---------- Organización ----------

export async function getOrganization(req, res) {
  try {
    const org = await settings.getOrganization(req.query || {});
    if (!org) return res.status(404).json({ ok: false, error: 'Organización no encontrada' });
    res.json(org);
  } catch (e) { sendError(res, e); }
}

export async function updateOrganization(req, res) {
  try {
    const check = validator.validateOrganization(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await settings.updateOrganization(req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

// ---------- Usuarios ----------

export async function listUsers(req, res) {
  try { res.json(await usersSvc.listUsers(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function getUserById(req, res) {
  try {
    const u = await usersSvc.getUserById(req.params.id, req.query || {});
    if (!u) return res.status(404).json({ ok: false, error: 'Usuario no encontrado' });
    res.json(u);
  } catch (e) { sendError(res, e); }
}

export async function updateUser(req, res) {
  try {
    const check = validator.validateUserUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await usersSvc.updateUser(req.params.id, req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

export async function updateUserStatus(req, res) {
  try {
    const check = validator.validateUserStatus(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await usersSvc.updateUserStatus(req.params.id, req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

export async function updateUserRoles(req, res) {
  try {
    const check = validator.validateUserRoles(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await usersSvc.updateUserRoles(req.params.id, req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

// ---------- Roles y permisos ----------

export async function listRoles(_req, res) {
  try { res.json(await rolesSvc.listRoles()); }
  catch (e) { sendError(res, e); }
}

export async function getPermissionMatrix(req, res) {
  try { res.json(await rolesSvc.getPermissionMatrix(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function updateRolePermissions(req, res) {
  try {
    const check = validator.validateRolePermissions(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await rolesSvc.updateRolePermissions(req.params.id, req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

// ---------- Catálogos ----------

export async function getCatalogs(req, res) {
  try { res.json(await catalogSvc.getCatalogs(req.query || {})); }
  catch (e) { sendError(res, e); }
}

export async function updateCatalogItem(req, res) {
  try {
    const check = validator.validateCatalogUpdate(req.body || {});
    if (!check.ok) return send400(res, check.errors);
    res.json({ ok: true, ...(await catalogSvc.updateCatalogItem(req.params.catalog, req.params.id, req.body || {}, ctxFrom(req))) });
  } catch (e) { sendError(res, e); }
}

// ---------- Simulación ----------

export async function resetDemo(req, res) {
  try { res.json({ ok: true, ...(await settings.resetDemo(req.body || {}, ctxFrom(req))) }); }
  catch (e) { sendError(res, e); }
}

export async function clearSimulatedEvents(req, res) {
  try { res.json({ ok: true, ...(await settings.clearSimulatedEvents(req.body || {}, ctxFrom(req))) }); }
  catch (e) { sendError(res, e); }
}
