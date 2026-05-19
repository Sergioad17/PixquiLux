export function applyAlertActionRules({ eventCode, requestedSeverityCode, currentSeverityCode }) {
  const code = String(eventCode || '').toLowerCase();
  let severityCode = requestedSeverityCode || currentSeverityCode;
  let requiresHumanReview = false;

  if (code === 'help_button_pressed') severityCode = 'critical';
  if (['possible_weapon', 'aggressive_motion', 'scream_detected'].includes(code)) requiresHumanReview = true;
  if (code === 'possible_weapon' && severityCode === 'info') severityCode = 'high';

  return { severityCode, requiresHumanReview };
}
