import { pool } from '../db/pool.js';
import { createSystemAuditLog } from '../utils/systemAudit.js';

/**
 * Servicio de Bitácora (system_audit_logs).
 * Lectura, agregación, línea de tiempo y exportación.
 */

const BASE_SELECT = `
  SELECT
    sal.system_audit_log_id,
    sal.organization_id,
    sal.module_name,
    sal.action,
    sal.entity_type,
    sal.entity_id,
    sal.description,
    sal.source,
    sal.ip_address,
    sal.previous_data,
    sal.new_data,
    sal.metadata,
    sal.created_at,
    sal.user_id,
    u.full_name AS user_name,
    sal.pole_id,
    p.pole_code,
    p.public_label AS pole_label,
    sal.zone_id,
    z.zone_name,
    sal.event_id,
    et.event_name,
    et.event_code,
    et.category AS event_category,
    es.severity_code,
    es.severity_name,
    es.severity_level,
    st.status_code AS event_status_code,
    st.status_name AS event_status_name,
    COALESCE(
      sal.route_session_id,
      e.route_session_id,
      CASE WHEN (sal.metadata->>'route_session_id') ~ '^[0-9]+$' THEN (sal.metadata->>'route_session_id')::bigint END
    ) AS route_session_id,
    COALESCE(
      sal.maintenance_report_id,
      CASE WHEN (sal.metadata->>'maintenance_report_id') ~ '^[0-9]+$' THEN (sal.metadata->>'maintenance_report_id')::bigint END
    ) AS maintenance_report_id,
    mr.title AS maintenance_title,
    ms.status_code AS maintenance_status_code,
    ms.status_name AS maintenance_status_name,
    COALESCE(
      sal.diagnostic_id,
      CASE WHEN (sal.metadata->>'diagnostic_id') ~ '^[0-9]+$' THEN (sal.metadata->>'diagnostic_id')::bigint END
    ) AS diagnostic_id,
    d.title AS diagnostic_title,
    d.risk_level AS diagnostic_risk_level,
    d.status AS diagnostic_status
  FROM system_audit_logs sal
  LEFT JOIN users u ON u.user_id = sal.user_id
  LEFT JOIN poles p ON p.pole_id = sal.pole_id
  LEFT JOIN zones z ON z.zone_id = sal.zone_id
  LEFT JOIN system_events e ON e.event_id = sal.event_id
  LEFT JOIN event_types et ON et.event_type_id = e.event_type_id
  LEFT JOIN event_severities es ON es.severity_id = e.severity_id
  LEFT JOIN event_statuses st ON st.event_status_id = e.event_status_id
  LEFT JOIN maintenance_reports mr ON mr.maintenance_report_id = COALESCE(
    sal.maintenance_report_id,
    CASE WHEN (sal.metadata->>'maintenance_report_id') ~ '^[0-9]+$' THEN (sal.metadata->>'maintenance_report_id')::bigint END
  )
  LEFT JOIN maintenance_statuses ms ON ms.maintenance_status_id = mr.maintenance_status_id
  LEFT JOIN intelligent_diagnostics d ON d.diagnostic_id = COALESCE(
    sal.diagnostic_id,
    CASE WHEN (sal.metadata->>'diagnostic_id') ~ '^[0-9]+$' THEN (sal.metadata->>'diagnostic_id')::bigint END
  )
`;

function isTrue(v) {
  return v === true || v === 'true' || v === '1' || v === 1;
}

function buildFilters(filters = {}) {
  const params = [];
  const where = [];

  if (filters.organization_id) {
    params.push(Number(filters.organization_id));
    where.push(`sal.organization_id = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${String(filters.search).toLowerCase()}%`);
    const i = `$${params.length}`;
    where.push(`(
      LOWER(sal.description) LIKE ${i}
      OR LOWER(sal.action) LIKE ${i}
      OR LOWER(sal.module_name) LIKE ${i}
      OR LOWER(COALESCE(p.pole_code, '')) LIKE ${i}
      OR LOWER(COALESCE(z.zone_name, '')) LIKE ${i}
      OR LOWER(COALESCE(u.full_name, '')) LIKE ${i}
      OR CAST(sal.system_audit_log_id AS TEXT) LIKE ${i}
    )`);
  }
  if (filters.module_name) {
    params.push(String(filters.module_name).toLowerCase());
    where.push(`LOWER(sal.module_name) = $${params.length}`);
  }
  if (filters.action) {
    params.push(filters.action);
    where.push(`sal.action = $${params.length}`);
  }
  if (filters.source) {
    params.push(String(filters.source).toLowerCase());
    where.push(`LOWER(sal.source) = $${params.length}`);
  }
  if (filters.entity_type) {
    params.push(String(filters.entity_type).toLowerCase());
    where.push(`LOWER(sal.entity_type) = $${params.length}`);
  }
  if (filters.user_id) {
    params.push(Number(filters.user_id));
    where.push(`sal.user_id = $${params.length}`);
  }
  if (filters.pole_id) {
    params.push(Number(filters.pole_id));
    where.push(`sal.pole_id = $${params.length}`);
  }
  if (filters.zone_id) {
    params.push(Number(filters.zone_id));
    where.push(`sal.zone_id = $${params.length}`);
  }
  if (filters.event_id) {
    params.push(Number(filters.event_id));
    where.push(`sal.event_id = $${params.length}`);
  }
  if (filters.route_session_id) {
    params.push(Number(filters.route_session_id));
    where.push(`sal.route_session_id = $${params.length}`);
  }
  if (filters.maintenance_report_id) {
    params.push(Number(filters.maintenance_report_id));
    where.push(`sal.maintenance_report_id = $${params.length}`);
  }
  if (filters.diagnostic_id) {
    params.push(Number(filters.diagnostic_id));
    where.push(`sal.diagnostic_id = $${params.length}`);
  }
  if (filters.severity) {
    params.push(String(filters.severity).toLowerCase());
    where.push(`LOWER(es.severity_code) = $${params.length}`);
  }
  if (filters.date_from) {
    params.push(filters.date_from);
    where.push(`sal.created_at >= $${params.length}`);
  }
  if (filters.date_to) {
    params.push(filters.date_to);
    where.push(`sal.created_at <= $${params.length}`);
  }
  if (isTrue(filters.only_critical)) {
    where.push(`(es.severity_code IN ('critical', 'high') OR (sal.metadata->>'severity_code') IN ('critical', 'high'))`);
  }
  if (isTrue(filters.only_auto)) {
    where.push(`sal.source IN ('system', 'auto', 'sensor', 'camera')`);
  }
  if (isTrue(filters.only_user)) {
    where.push(`sal.source = 'user'`);
  }

  return { where, params };
}

export async function listLogs(filters = {}) {
  const { where, params } = buildFilters(filters);
  const page  = Math.max(1, Number(filters.page) || 1);
  const limit = Math.max(1, Math.min(500, Number(filters.limit) || 50));
  const offset = (page - 1) * limit;

  params.push(limit);
  params.push(offset);

  const rowsQuery = `
    ${BASE_SELECT}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY sal.created_at DESC, sal.system_audit_log_id DESC
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;

  const countParams = params.slice(0, params.length - 2);
  const countQuery = `
    SELECT COUNT(*)::int AS total
      FROM system_audit_logs sal
      LEFT JOIN system_events e ON e.event_id = sal.event_id
      LEFT JOIN event_severities es ON es.severity_id = e.severity_id
      LEFT JOIN poles p ON p.pole_id = sal.pole_id
      LEFT JOIN zones z ON z.zone_id = sal.zone_id
      LEFT JOIN users u ON u.user_id = sal.user_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
  `;

  const [rowsRes, countRes] = await Promise.all([
    pool.query(rowsQuery, params),
    pool.query(countQuery, countParams)
  ]);

  return {
    rows: rowsRes.rows,
    pagination: {
      page,
      limit,
      total: countRes.rows[0]?.total ?? 0,
      pages: Math.max(1, Math.ceil((countRes.rows[0]?.total ?? 0) / limit))
    }
  };
}

export async function getLogById(id) {
  const { rows } = await pool.query(`${BASE_SELECT} WHERE sal.system_audit_log_id = $1`, [id]);
  return rows[0] || null;
}

export async function getLogsSummary(filters = {}) {
  const { where, params } = buildFilters(filters);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE sal.created_at::date = CURRENT_DATE)::int AS events_today,
       COUNT(*) FILTER (WHERE LOWER(sal.module_name) = 'alertas')::int AS alerts_generated,
       COUNT(*) FILTER (WHERE sal.source IN ('system','auto','sensor','camera'))::int AS automatic_actions,
       COUNT(*) FILTER (WHERE sal.source = 'user')::int AS user_actions,
       COUNT(*) FILTER (WHERE LOWER(sal.module_name) = 'mantenimiento')::int AS maintenance_updated,
       COUNT(*) FILTER (WHERE LOWER(sal.module_name) = 'trayecto_seguro')::int AS routes_registered,
       COUNT(*) FILTER (WHERE LOWER(sal.module_name) = 'diagnostico')::int AS diagnostics_generated,
       COUNT(*) FILTER (
         WHERE es.severity_code IN ('critical','high')
            OR (sal.metadata->>'severity_code') IN ('critical','high')
       )::int AS critical_events,
       COUNT(*) FILTER (WHERE sal.source = 'simulation')::int AS simulation_events
     FROM system_audit_logs sal
     LEFT JOIN system_events e ON e.event_id = sal.event_id
     LEFT JOIN event_severities es ON es.severity_id = e.severity_id
     LEFT JOIN poles p ON p.pole_id = sal.pole_id
     LEFT JOIN zones z ON z.zone_id = sal.zone_id
     LEFT JOIN users u ON u.user_id = sal.user_id
     ${whereSql}`,
    params
  );

  return rows[0] || {};
}

const TIMELINE_COLUMN_BY_ENTITY = {
  pole: 'sal.pole_id',
  zone: 'sal.zone_id',
  system_event: 'sal.event_id',
  route_session: 'sal.route_session_id',
  maintenance_report: 'sal.maintenance_report_id',
  diagnostic: 'sal.diagnostic_id'
};

export async function getEntityTimeline({ entity_type, entity_id, limit = 200 }) {
  const type = String(entity_type || '').toLowerCase();
  const idCol = TIMELINE_COLUMN_BY_ENTITY[type];

  const lim = Math.max(1, Math.min(500, Number(limit) || 200));
  const params = [Number(entity_id), lim];
  let where;

  if (idCol) {
    where = `${idCol} = $1`;
  } else {
    // fallback genérico por entity_type + entity_id
    params.unshift(type);
    // params = [type, entity_id, lim]
    where = `LOWER(sal.entity_type) = $1 AND sal.entity_id = $2`;
  }

  const limPlaceholder = `$${params.length}`;
  const { rows } = await pool.query(
    `${BASE_SELECT}
      WHERE ${where}
      ORDER BY sal.created_at ASC, sal.system_audit_log_id ASC
      LIMIT ${limPlaceholder}`,
    params
  );
  return rows;
}

export async function createManualLog(payload, { userId = null, ip = null } = {}) {
  return createSystemAuditLog({
    ...payload,
    user_id: payload.user_id ?? userId,
    ip_address: payload.ip_address ?? ip,
    source: payload.source || 'user'
  });
}

export async function exportLogs(filters = {}) {
  // Sin paginación: hasta 5 000 registros por seguridad
  const { where, params } = buildFilters(filters);
  params.push(5000);
  const { rows } = await pool.query(
    `${BASE_SELECT}
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY sal.created_at DESC
     LIMIT $${params.length}`,
    params
  );
  return rows;
}

const CSV_COLUMNS = [
  'system_audit_log_id', 'created_at', 'module_name', 'action', 'entity_type',
  'entity_id', 'description', 'source', 'user_name', 'pole_code', 'zone_name',
  'event_id', 'event_name', 'severity_code', 'severity_name',
  'route_session_id', 'maintenance_report_id', 'diagnostic_id', 'ip_address'
];

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(rows = []) {
  const header = CSV_COLUMNS.join(',');
  const body = rows.map((r) => CSV_COLUMNS.map((c) => csvEscape(r[c])).join(',')).join('\n');
  return `${header}\n${body}`;
}
