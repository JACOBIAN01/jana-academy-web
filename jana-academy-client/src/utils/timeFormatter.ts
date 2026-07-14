/**
 * Formats any date string or Date object to Indian Standard Time (IST).
 * Format: HH:MM:SS AM/PM (e.g. 10:25:40 AM)
 */
export function formatIndianTime(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "";
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch (error) {
    console.error("Error formatting IST:", error);
    return "";
  }
}

/**
 * Returns a ticking live clock for Indian Standard Time (IST).
 */
export function getLiveIndianTime(): string {
  return formatIndianTime(new Date());
}

/**
 * Formats a duration in seconds into a friendly reader display:
 * E.g., 65 -> "1m 5s", 15 -> "15s"
 */
export function formatDuration(seconds: number | undefined | null): string {
  if (seconds === undefined || seconds === null || isNaN(seconds)) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m > 0) {
    return `${m}m ${s}s`;
  }
  return `${s}s`;
}
