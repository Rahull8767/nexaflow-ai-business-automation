/**
 * Parse ISO timestamps from backend (treating naive SQLite timestamps as UTC)
 * and format them in the user's local timezone.
 */
export function parseUtcDate(iso: string): Date {
  const normalized =
    iso.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`;
  return new Date(normalized);
}

export function formatLocalTime(iso: string): string {
  try {
    return parseUtcDate(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatLocalDateTime(iso: string): string {
  try {
    return parseUtcDate(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function formatLocalDate(iso: string): string {
  try {
    return parseUtcDate(iso).toLocaleDateString();
  } catch {
    return iso;
  }
}
