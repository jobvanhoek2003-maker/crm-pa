import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { assigneeLabel, durationMinutes, formatDuration, placeLabel } from "@/lib/meetings";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { FormattedText } from "@/components/meetings/FormattedText";
import { MeetingBadge } from "@/components/meetings/MeetingBadge";
import { deleteMeeting } from "@/actions/meetings";

export const dynamic = "force-dynamic";

export default async function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await prisma.meeting.findUnique({
    where: { id },
    include: {
      company: true,
      department: true,
      deal: true,
      attendees: { orderBy: { name: "asc" } },
      actionItems: { include: { contact: true }, orderBy: { position: "asc" } },
    },
  });
  if (!m) notFound();

  const place = placeLabel(m);
  const people = [...m.attendees.map((a) => a.name), ...(m.externalAttendees ? [m.externalAttendees] : [])];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/meetings" className="text-sm text-slate-500 hover:text-slate-900">← Alle meetings</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{m.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
              <MeetingBadge form={m.form} />
              {m.isDraft ? <Badge tone="warn">Concept</Badge> : null}
              <span>
                {formatDate(m.date)} · {m.startTime}–{m.endTime} ({formatDuration(durationMinutes(m.startTime, m.endTime))})
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/meetings/${m.id}/bewerken`}
              className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50"
            >
              Bewerken
            </Link>
            <ConfirmForm action={deleteMeeting} hidden={{ id: m.id }} message={`Meetingverslag "${m.title}" verwijderen? Taken die hieruit zijn gemaakt blijven bestaan.`}>
              Verwijderen
            </ConfirmForm>
          </div>
        </div>
      </div>

      <Card>
        <CardBody>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Klant</dt>
              <dd><Link href={`/klanten/${m.companyId}`} className="text-teal-700 hover:underline">{m.company.name}</Link></dd>
            </div>
            <div>
              <dt className="text-slate-500">Traject</dt>
              <dd>{m.deal ? <Link href={`/trajecten/${m.deal.id}`} className="text-teal-700 hover:underline">{m.deal.title}</Link> : "—"}</dd>
            </div>
            {m.department ? (
              <div>
                <dt className="text-slate-500">Afdeling</dt>
                <dd>{m.department.name}</dd>
              </div>
            ) : null}
            {place ? (
              <div>
                <dt className="text-slate-500">{m.form === "ONLINE" ? "Platform" : "Locatie"}</dt>
                <dd className="whitespace-pre-line">{place}</dd>
              </div>
            ) : null}
            {m.meetingUrl ? (
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Link</dt>
                <dd>
                  <a href={m.meetingUrl} target="_blank" rel="noopener noreferrer" className="break-all text-teal-700 hover:underline">{m.meetingUrl}</a>
                </dd>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Aanwezig</dt>
              <dd>{people.length ? people.join(", ") : "—"}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      {m.agenda ? (
        <Card>
          <CardHeader><CardTitle>Agenda</CardTitle></CardHeader>
          <CardBody><p className="whitespace-pre-line text-sm">{m.agenda}</p></CardBody>
        </Card>
      ) : null}
      {m.notes ? (
        <Card>
          <CardHeader><CardTitle>Besproken</CardTitle></CardHeader>
          <CardBody><FormattedText text={m.notes} /></CardBody>
        </Card>
      ) : null}
      {m.decisions ? (
        <Card>
          <CardHeader><CardTitle>Besluiten en afspraken</CardTitle></CardHeader>
          <CardBody><FormattedText text={m.decisions} /></CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader><CardTitle>Actiepunten</CardTitle></CardHeader>
        <CardBody className="py-1">
          {m.actionItems.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">Geen actiepunten.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {m.actionItems.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className={a.done ? "text-slate-400 line-through" : "font-medium text-slate-900"}>{a.description}</p>
                    <p className="text-xs text-slate-500">{a.deadline ? `Deadline ${formatDate(a.deadline)}` : "Geen deadline"}</p>
                  </div>
                  <Badge tone={a.assignee === "ME" ? "accent" : "warn"}>{assigneeLabel(a)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {m.nextMeetingDate ? (
        <Card>
          <CardBody className="text-sm">
            <span className="text-slate-500">Volgende afspraak: </span>
            <strong>{formatDate(m.nextMeetingDate)}</strong>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
