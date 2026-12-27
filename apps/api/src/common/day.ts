const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

/** Nepal calendar day key (YYYY-MM-DD). Nepal uses a fixed +05:45 offset with no DST. */
export function nepalDayKey(now = new Date()): string {
  return new Date(now.getTime() + NEPAL_OFFSET_MS).toISOString().slice(0, 10);
}

/** UTC instants for the start and end of the current Nepal calendar day. */
export function nepalDayRange(now = new Date()): { day: string; start: Date; end: Date } {
  const day = nepalDayKey(now);
  const [year, month, date] = day.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, date) - NEPAL_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { day, start, end };
}

export function dayIndexFromKey(dayKey: string): number {
  const [year, month, date] = dayKey.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, date) / (24 * 60 * 60 * 1000));
}
