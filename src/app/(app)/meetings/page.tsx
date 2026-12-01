import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { monthLabel, monthRange, recentMonths } from "@/lib/dates";
import { durationMinutes, formatDuration } from "@/lib/meetings";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MeetingBadge } from "@/components/meetings/MeetingBadge";
import { MeetingFilters } from "@/components/meetings/MeetingFilters";

export const dynamic = "force-dynamic";

type SP = { q?: string; company?: string; deal?: string; form?: string; month?: string };

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const month = sp.month && monthRange(sp.month) ? sp.month : "all";
  const range = month === "all" ? null : monthRange(month);
  const form = sp.form ?? "";
  const has = (v: string) => ({ contains: v, mode: "insensitive" as const });

  const [meetings, companies, deals] = await Promise.all([
    prisma.meeting.findMany({
      where: {
        ...(sp.company ? { companyId: sp.company } : {}),
        ...(sp.deal ? { dealId: sp.deal } : {}),
        ...(form === "PHYSICAL" ? { form: { in: ["ONSITE_CLIENT", "ONSITE_OWN"] } } : form ? { form } : {}),
        ...(range ? { date: range } : {}),
        ...(q ? { OR: [{ title: has(q) }, { agenda: has(q) }, { notes: has(q) }, { decisions: has(q) }, { externalAttendees: has(q) }, { attendees: { some: { name: has(q) } } }] } : {}),
      },
      orderBy: [{ date: "desc" }, { startTime: "desc" }],
      include: { company: true, deal: true },
    }),
    prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.deal.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, companyId: true } }),
  ]);

  const months = [...new Set([...recentMonths(12), ...(month !== "all" ? [month] : [])])]
    .sort()
    .reverse()
    .map((m) => ({ value: m, label: monthLabel(m) }));
  const filtered = !!(q || sp.company || sp.deal || form || range);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Meetings</h1>
        <Link href="/meetings/nieuw" className="inline-flex h-10 items-center rounded-md bg-[color:var(--accent)] px-4 text-sm font-medium text-white hover:bg-teal-800">
          + Meetingverslag
        </Link>
      </div>

      <MeetingFilters
        current={{ q, company: sp.company ?? "", deal: sp.deal ?? "", form, month }}
        companies={companies}
        deals={deals}
        months={months}
      />

      {meetings.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          {filtered ? "Geen meetings gevonden voor deze selectie." : "Nog geen meetingverslagen."}
        </Card>
      ) : (
        <Card className="divide-y divide-slate-200">
          {meetings.map((m) => (
            <Link key={m.id} href={`/meetings/${m.id}`} className="block px-5 py-4 hover:bg-slate-50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{m.title}</p>
                <div className="flex items-center gap-2">
                  {m.isDraft ? <Badge tone="warn">Concept</Badge> : null}
                  <MeetingBadge form={m.form} />
                </div>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {m.company.name}
                {m.deal ? ` · ${m.deal.title}` : ""} · {formatDate(m.date)}, {m.startTime}–{m.endTime} ({formatDuration(durationMinutes(m.startTime, m.endTime))})
              </p>
            </Link>
          ))}
        </Card>
      )}
      <p className="text-xs text-slate-400">{meetings.length} {meetings.length === 1 ? "meeting" : "meetings"}</p>
    </div>
  );
}
