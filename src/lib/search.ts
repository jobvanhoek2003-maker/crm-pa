import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { ACTIVITY_KIND_LABEL, DEAL_STAGE_LABEL, type ActivityKind, type DealStage } from "@/lib/labels";

export type SearchItem = { id: string; title: string; subtitle: string; href: string };
export type SearchGroup = { kind: string; label: string; items: SearchItem[] };

const LIMIT = 5;
const has = (q: string) => ({ contains: q, mode: "insensitive" as const });

function snippet(text: string, q: string): string {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  const start = Math.max(0, i - 30);
  const part = text.slice(start, start + 90).replace(/\s+/g, " ").trim();
  return (start > 0 ? "…" : "") + part + (start + 90 < text.length ? "…" : "");
}

// Doorzoekt alle onderdelen (niet hoofdlettergevoelig) en groepeert per soort.
export async function searchAll(raw: string): Promise<SearchGroup[]> {
  const q = raw.trim();
  if (q.length < 2) return [];

  const [companies, departments, contacts, deals, notes, meetings] = await Promise.all([
    prisma.company.findMany({
      where: { OR: [{ name: has(q) }, { website: has(q) }, { address: has(q) }, { notes: has(q) }] },
      orderBy: { name: "asc" },
      take: LIMIT,
    }),
    prisma.department.findMany({
      where: { OR: [{ name: has(q) }, { description: has(q) }] },
      include: { company: true },
      orderBy: { name: "asc" },
      take: LIMIT,
    }),
    prisma.contact.findMany({
      where: { OR: [{ name: has(q) }, { role: has(q) }, { email: has(q) }, { phone: has(q) }, { notes: has(q) }] },
      include: { company: true },
      orderBy: { name: "asc" },
      take: LIMIT,
    }),
    prisma.deal.findMany({
      where: { OR: [{ title: has(q) }, { description: has(q) }] },
      include: { company: true },
      orderBy: { title: "asc" },
      take: LIMIT,
    }),
    prisma.activity.findMany({
      where: { text: has(q) },
      include: { company: true },
      orderBy: { date: "desc" },
      take: LIMIT,
    }),
    prisma.meeting.findMany({
      where: { OR: [{ title: has(q) }, { agenda: has(q) }, { notes: has(q) }, { decisions: has(q) }, { externalAttendees: has(q) }] },
      include: { company: true },
      orderBy: { date: "desc" },
      take: LIMIT,
    }),
  ]);

  const groups: SearchGroup[] = [
    {
      kind: "company",
      label: "Klanten",
      items: companies.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.website ?? c.address?.split("\n")[0] ?? "",
        href: `/klanten/${c.id}`,
      })),
    },
    {
      kind: "department",
      label: "Afdelingen",
      items: departments.map((d) => ({
        id: d.id,
        title: d.name,
        subtitle: d.company.name,
        href: `/klanten/${d.companyId}#afdeling-${d.id}`,
      })),
    },
    {
      kind: "contact",
      label: "Contactpersonen",
      items: contacts.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: [c.role, c.company.name].filter(Boolean).join(" · "),
        href: `/klanten/${c.companyId}#contact-${c.id}`,
      })),
    },
    {
      kind: "deal",
      label: "Trajecten",
      items: deals.map((d) => ({
        id: d.id,
        title: d.title,
        subtitle: `${d.company.name} · ${DEAL_STAGE_LABEL[d.stage as DealStage] ?? d.stage}`,
        href: `/trajecten/${d.id}`,
      })),
    },
    {
      kind: "note",
      label: "Notities",
      items: notes.map((n) => ({
        id: n.id,
        title: snippet(n.text, q),
        subtitle: `${n.company.name} · ${ACTIVITY_KIND_LABEL[n.kind as ActivityKind] ?? n.kind}`,
        href: `/klanten/${n.companyId}#notitie-${n.id}`,
      })),
    },
    {
      kind: "meeting",
      label: "Meetings",
      items: meetings.map((m) => ({
        id: m.id,
        title: m.title,
        subtitle: `${m.company.name} · ${formatDate(m.date)}`,
        href: `/meetings/${m.id}`,
      })),
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}
