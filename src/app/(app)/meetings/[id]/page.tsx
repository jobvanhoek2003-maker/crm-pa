import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { assigneeLabel, buildSummary, durationHours, durationMinutes, formatDuration, placeLabel } from "@/lib/meetings";
import { getFormCompanies } from "@/lib/options";
import { storedDateStr } from "@/lib/dates";
import { formatEuro, formatHours } from "@/lib/format";
import { TimeEntryDialog } from "@/components/forms/TimeEntryDialog";
import { CopySummaryButton } from "@/components/meetings/CopySummaryButton";
import { ActionItemCheck } from "@/components/meetings/ActionItemCheck";
import { registerMeetingHours } from "@/actions/meetings";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { FormattedText } from "@/components/meetings/FormattedText";
import { MeetingBadge } from "@/components/meetings/MeetingBadge";
import { deleteMeeting } from "@/actions/meetings";

export const dynamic = "force-dynamic";

export default async function MeetingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nieuw?: string }>;
}) {
  const { id } = await params;
  const { nieuw } = await searchParams;
  const m = await prisma.meeting.findUnique({
    where: { id },
    include: {
      company: true,
      department: true,
      deal: true,
      attendees: { orderBy: { name: "asc" } },
      actionItems: { include: { contact: true, task: true }, orderBy: { position: "asc" } },
      timeEntry: true,
    },
  });
  if (!m) notFound();
  const companies = await getFormCompanies();
  const hours = durationHours(m.startTime, m.endTime);
  const summary = buildSummary(m);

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

      {!m.isDraft ? (
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">Een nette tekst met onderwerp, aanwezigen, besluiten en actiepunten om in een e-mail naar de klant te plakken.</p>
            <CopySummaryButton text={summary} />
          </CardBody>
        </Card>
      ) : (
        <Card className="border-amber-200 bg-amber-50">
          <CardBody className="flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
            <p>Dit verslag is nog een concept. Open het om verder te schrijven en op te slaan.</p>
            <Link href={`/meetings/${m.id}/bewerken`} className="inline-flex h-8 items-center rounded-md bg-amber-600 px-3 text-sm font-medium text-white hover:bg-amber-700">Verder invullen</Link>
          </CardBody>
        </Card>
      )}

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
              {m.actionItems.map((a) => {
                const mine = a.assignee === "ME";
                const done = mine ? !!a.task?.done : a.done;
                return (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="flex items-start gap-3">
                      {mine ? (
                        <span className={`mt-0.5 inline-block h-5 w-5 shrink-0 rounded border ${done ? "border-teal-700 bg-teal-700" : "border-slate-300"}`} aria-label={done ? "Taak afgerond" : "Taak open"} />
                      ) : (
                        <ActionItemCheck id={a.id} done={a.done} title={a.description} />
                      )}
                      <div>
                        <p className={done ? "text-slate-400 line-through" : "font-medium text-slate-900"}>{a.description}</p>
                        <p className="text-xs text-slate-500">
                          {a.deadline ? `Deadline ${formatDate(a.deadline)}` : "Geen deadline"}
                          {mine ? (a.task ? <> · <Link href="/taken" className="text-teal-700 hover:underline">staat in je taken</Link></> : "") : " · wacht op klant"}
                        </p>
                      </div>
                    </div>
                    <Badge tone={mine ? "accent" : "warn"}>{assigneeLabel(a)}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>

      {!m.isDraft ? (
        <Card className={nieuw === "1" && !m.timeEntryId ? "border-teal-300 ring-1 ring-teal-200" : ""}>
          <CardHeader><CardTitle>Uren</CardTitle></CardHeader>
          <CardBody className="flex flex-wrap items-center justify-between gap-3 text-sm">
            {m.timeEntry ? (
              <>
                <p>
                  <strong>{formatHours(m.timeEntry.hours)}</strong> geregistreerd ({formatEuro(m.timeEntry.hours * m.timeEntry.rateUsed)}).
                </p>
                <Link href="/uren" className="text-teal-700 hover:underline">Naar uren</Link>
              </>
            ) : (
              <>
                <p className="text-slate-600">
                  {nieuw === "1" ? "Verslag opgeslagen. " : ""}Wil je de uren van deze meeting registreren ({formatDuration(durationMinutes(m.startTime, m.endTime))})?
                </p>
                <TimeEntryDialog
                  companies={companies}
                  action={registerMeetingHours.bind(null, m.id)}
                  trigger={{ label: "Uren registreren", variant: nieuw === "1" ? "primary" : "secondary" }}
                  title="Uren registreren"
                  defaults={{ date: storedDateStr(m.date), hours: hours ?? undefined, description: m.title, companyId: m.companyId, dealId: m.dealId }}
                />
              </>
            )}
          </CardBody>
        </Card>
      ) : null}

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
