export interface SplitAgentName {
  firstName: string;
  middleName: string;
  lastName: string;
}

/**
 * Splits a combined agent display name into first, middle, and last parts.
 * - One token → firstName only
 * - Two tokens → first + last
 * - Three or more → first + middle (joined) + last
 *
 * @param fullName - Combined name from agent-detail API.
 * @returns Parsed name parts (may be empty strings).
 */
export function splitAgentDisplayName(fullName: string): SplitAgentName {
  const tokens = fullName.trim().split(/\s+/).filter((part) => part.length > 0);
  if (tokens.length === 0) {
    return { firstName: '', middleName: '', lastName: '' };
  }
  if (tokens.length === 1) {
    return { firstName: tokens[0], middleName: '', lastName: '' };
  }
  if (tokens.length === 2) {
    return { firstName: tokens[0], middleName: '', lastName: tokens[1] };
  }
  return {
    firstName: tokens[0],
    middleName: tokens.slice(1, -1).join(' '),
    lastName: tokens[tokens.length - 1],
  };
}

/**
 * Converts an HTML date input value (YYYY-MM-DD) to edit-agent API format (DD-MM-YYYY).
 *
 * @param isoYyyyMmDd - Value from `<input type="date" />`.
 * @returns Formatted date string, or empty string if input is invalid.
 */
export function formatDateOfBirthForEditApi(isoYyyyMmDd: string): string {
  const trimmed = isoYyyyMmDd.trim();
  if (trimmed === '') {
    return '';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  const [, year, month, day] = match;
  return `${day}-${month}-${year}`;
}

/**
 * Case-insensitive trimmed string equality for matching LOV labels.
 *
 * @param a - First string.
 * @param b - Second string.
 * @returns Whether both normalize to the same value.
 */
export function namesMatchIgnoreCase(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
