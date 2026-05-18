/**
 * Converts API date strings (often ISO 8601) to `YYYY-MM-DD` for HTML `type="date"` inputs.
 *
 * @param apiValue - Raw commissioning date from the backend; may be empty.
 * @returns A date-only string suitable for `<input type="date" />`, or empty when input is blank.
 */
export function formatCommissioningDateForWizardInput(apiValue: string): string {
  const trimmed = apiValue.trim();
  if (trimmed === '') {
    return '';
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    const slice = trimmed.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(slice) ? slice : '';
  }
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
