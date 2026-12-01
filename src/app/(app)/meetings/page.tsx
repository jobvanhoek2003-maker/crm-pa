import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { durationMinutes, formatDuration } from "@/lib/meetings";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MeetingBadge } from "@/components/meetings/MeetingBadge";

export const dynamic = "force-dynamic";

export default async function MeetingsPage() {
  const meetings = await prisma.meeting.findMany({
    orderBy: [{ date: "desc" }, { startTime: "desc" }],
    include: { company: true, deal: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Meetings</h1>
        <Link href="/meetings/nieuw" className="inline-flex h-10 items-center rounded-md bg-[color:var(--accent)] px-4 text-sm font-medium text-white hover:bg-teal-800">
          + Meetingverslag
        </Link>
      </div>
      {meetings.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">Nog geen meetingverslagen.</Card>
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
    </div>
  );
}
