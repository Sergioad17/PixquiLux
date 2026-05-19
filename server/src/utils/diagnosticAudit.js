import { pool } from '../db/pool.js';

export async function logDiagnosticAction(client, {
  diagnosticId,
  userId = null,
  action,
  previousData = null,
  newData = null,
  description = null
}) {
  await client.query(
    `INSERT INTO diagnostic_audit_logs (
      diagnostic_id, user_id, action, previous_data, new_data, description
    ) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6)`,
    [
      diagnosticId,
      userId,
      action,
      previousData ? JSON.stringify(previousData) : null,
      newData ? JSON.stringify(newData) : null,
      description
    ]
  );
}

export async function listDiagnosticAudit(client, diagnosticId, { limit = 100 } = {}) {
  const { rows } = await client.query(
    `SELECT diagnostic_audit_log_id, diagnostic_id, user_id, action,
            previous_data, new_data, description, created_at
       FROM diagnostic_audit_logs
      WHERE diagnostic_id = $1
      ORDER BY created_at DESC
      LIMIT $2`,
    [diagnosticId, Math.max(1, Number(limit) || 100)]
  );
  return rows;
}

export async function getDiagnosticAudit(diagnosticId, options = {}) {
  const client = await pool.connect();
  try {
    return await listDiagnosticAudit(client, diagnosticId, options);
  } finally {
    client.release();
  }
}
