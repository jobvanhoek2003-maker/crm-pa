// Datums als "YYYY-MM-DD"-strings: eenvoudig te vergelijken zonder tijdzone-gedoe.

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

// Zondag van de huidige week (week loopt ma-zo).
export function endOfWeekStr(): string {
  const d = new Date();
  const daysToSunday = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + daysToSunday);
  return toDateStr(d);
}

// Opgeslagen datums zijn UTC-middernacht van de gekozen dag.
export function storedDateStr(d: Date | null | undefined): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

// "2026-12" → [begin, einde) als UTC-datums, passend bij opgeslagen datums.
export function monthRange(month: string): { gte: Date; lt: Date } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return null;
  return { gte: new Date(Date.UTC(y, mo - 1, 1)), lt: new Date(Date.UTC(y, mo, 1)) };
}

export function currentMonthStr(): string {
  return todayStr().slice(0, 7);
}

const monthFmt = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" });

export function monthLabel(month: string): string {
  const r = monthRange(month);
  return r ? monthFmt.format(r.gte) : month;
}

// Laatste n maanden, nieuwste eerst.
export function recentMonths(n = 12): string[] {
  const d = new Date();
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
  }
  return out;
}
