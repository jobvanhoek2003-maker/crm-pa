import { formatDate } from "@/lib/format";
import {
  ASSIGNEE_LABEL,
  MEETING_FORM_LABEL,
  MEETING_PLATFORM_LABEL,
  type Assignee,
  type MeetingForm,
  type MeetingPlatform,
} from "@/lib/labels";

// "HH:MM" -> minuten sinds middernacht (null bij ongeldige invoer)
export function toMinutes(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function durationMinutes(start: string, end: string): number | null {
  const a = toMinutes(start);
  const b = toMinutes(end);
  if (a == null || b == null || b <= a) return null;
  return b - a;
}

export function formatDuration(minutes: number | null): string {
  if (minutes == null) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} u` : `${h} u ${m} min`;
}

// Duur in uren op 2 decimalen, voor de urenregistratie.
export function durationHours(start: string, end: string): number | null {
  const min = durationMinutes(start, end);
  return min == null ? null : Math.round((min / 60) * 100) / 100;
}

export function isOnline(form: string): boolean {
  return form === "ONLINE" || form === "PHONE";
}

export function formLabel(form: string): string {
  return MEETING_FORM_LABEL[form as MeetingForm] ?? form;
}

export function placeLabel(m: { form: string; platform: string | null; location: string | null }): string {
  if (m.form === "ONLINE") return m.platform ? (MEETING_PLATFORM_LABEL[m.platform as MeetingPlatform] ?? m.platform) : "Online";
  if (m.form === "PHONE") return "Telefonisch";
  return m.location ?? "";
}

export function assigneeLabel(item: { assignee: string; contact?: { name: string } | null }): string {
  if (item.assignee === "CONTACT" && item.contact) return item.contact.name;
  return ASSIGNEE_LABEL[item.assignee as Assignee] ?? item.assignee;
}

type SummaryInput = {
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  form: string;
  platform: string | null;
  location: string | null;
  company: { name: string };
  attendees: { name: string }[];
  externalAttendees: string | null;
  decisions: string | null;
  actionItems: { description: string; assignee: string; contact?: { name: string } | null; deadline: Date | null }[];
  nextMeetingDate: Date | null;
};

// Nette tekst om in een e-mail naar de klant te plakken.
export function buildSummary(m: SummaryInput): string {
  const lines: string[] = [];
  lines.push(`Onderwerp: ${m.title}`);
  lines.push(`Klant: ${m.company.name}`);
  lines.push(`Datum: ${formatDate(m.date)}, ${m.startTime}–${m.endTime} (${formLabel(m.form)}${placeLabel(m) ? `, ${placeLabel(m)}` : ""})`);
  const people = [...m.attendees.map((a) => a.name), ...(m.externalAttendees ? [m.externalAttendees] : [])];
  if (people.length) lines.push(`Aanwezig: ${people.join(", ")}`);
  if (m.decisions?.trim()) {
    lines.push("", "Besluiten en afspraken:", ...m.decisions.trim().split("\n").map((l) => (/^\s*[-*]\s/.test(l) ? l : `- ${l}`)));
  }
  if (m.actionItems.length) {
    lines.push("", "Actiepunten:");
    for (const a of m.actionItems) {
      const who = assigneeLabel(a);
      lines.push(`- ${a.description} (${who}${a.deadline ? `, uiterlijk ${formatDate(a.deadline)}` : ""})`);
    }
  }
  if (m.nextMeetingDate) lines.push("", `Volgende afspraak: ${formatDate(m.nextMeetingDate)}`);
  return lines.join("\n");
}
