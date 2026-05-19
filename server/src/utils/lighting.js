/**
 * Helpers para emitir comandos de iluminación.
 */

export async function issueLightingCommand(client, {
  poleId,
  targetIntensityPercent,
  reason,
  requestedByEventId = null,
  commandStatus = 'aplicado'
}) {
  if (poleId == null) throw new Error('lighting.issueLightingCommand requiere poleId.');
  if (targetIntensityPercent == null) {
    throw new Error('lighting.issueLightingCommand requiere targetIntensityPercent.');
  }
  const intensity = Math.max(0, Math.min(100, Number(targetIntensityPercent)));

  const result = await client.query(
    `INSERT INTO lighting_commands (
       pole_id, requested_by_event_id, target_intensity_percent, reason,
       command_status, issued_at, applied_at
     ) VALUES ($1, $2, $3, $4, $5, now(),
       CASE WHEN $5::varchar = 'aplicado'::varchar THEN now() ELSE NULL END)
     RETURNING lighting_command_id, issued_at, applied_at`,
    [poleId, requestedByEventId, intensity, reason, commandStatus]
  );
  return result.rows[0];
}
