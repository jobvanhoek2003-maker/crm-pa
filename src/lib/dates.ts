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
