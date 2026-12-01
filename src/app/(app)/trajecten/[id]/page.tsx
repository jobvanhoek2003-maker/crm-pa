import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getFormCompanies } from "@/lib/options";
import { storedDateStr } from "@/lib/dates";
import { formatDate, formatEuro, formatHours } from "@/lib/format";
import { ACTIVITY_KIND_LABEL, DEAL_STAGE_LABEL, type ActivityKind, type DealStage } from "@/lib/labels";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { DealDialog } from "@/components/forms/DealDialog";
import { TimeEntryDialog } from "@/components/forms/TimeEntryDialog";
import { MeetingRows } from "@/components/meetings/MeetingRows";
import { TaskRow, type TaskItem } from "@/components/tasks/TaskRow";
import { deleteDeal, updateDeal } from "@/actions/deals";
import { createTimeEntry } from "@/actions/time-entries";

export const dynamic = "force-dynamic";

export default async function TrajectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      company: true,
      department: true,
      timeEntries: { orderBy: { date: "desc" } },
      meetings: { orderBy: [{ date: "desc" }, { startTime: "desc" }] },
      activities: { orderBy: { date: "desc" } },
      tasks: { include: { contact: true }, orderBy: [{ done: "asc" }, { deadline: "asc" }] },
    },
  });
  if (!deal) notFound();
  const companies = await getFormCompanies();

  const hours = deal.timeEntries.reduce((s, e) => s + e.hours, 0);
  const amount = deal.timeEntries.reduce((s, e) => s + e.hours * e.rateUsed, 0);
  const tasks: TaskItem[] = deal.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    done: t.done,
    deadline: storedDateStr(t.deadline),
    companyId: t.companyId,
    companyName: null,
    contactId: t.contactId,
    contactName: t.contact?.name ?? null,
    dealId: t.dealId,
    dealTitle: null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/trajecten" className="text-sm text-slate-500 hover:text-slate-900">
          ← Alle trajecten
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{deal.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              <Link href={`/klanten/${deal.companyId}`} className="hover:underline">
                {deal.company.name}
              </Link>
              {deal.department ? ` · ${deal.department.name}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="accent">{DEAL_STAGE_LABEL[deal.stage as DealStage]}</Badge>
            <DealDialog
              companies={companies}
              action={updateDeal.bind(null, deal.id)}
              trigger={{ label: "Bewerken" }}
              title="Traject bewerken"
              defaults={{
                companyId: deal.companyId,
                departmentId: deal.departmentId,
                title: deal.title,
                stage: deal.stage,
                value: deal.value,
                hourlyRate: deal.hourlyRate,
                startDate: storedDateStr(deal.startDate),
                endDate: storedDateStr(deal.endDate),
                description: deal.description,
              }}
            />
            <ConfirmForm
              action={deleteDeal}
              hidden={{ id: deal.id, redirectTo: "/trajecten" }}
              message={`Traject "${deal.title}" verwijderen? De uren blijven bestaan, maar horen dan niet meer bij een traject.`}
            >
              Verwijderen
            </ConfirmForm>
          </div>
        </div>
      </div>

      <Card>
        <CardBody>
          <dl className="grid gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-slate-500">Waarde</dt>
              <dd>{formatEuro(deal.value)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Uurtarief</dt>
              <dd>{deal.hourlyRate != null ? formatEuro(deal.hourlyRate) : `${formatEuro(deal.company.defaultHourlyRate)} (klant)`}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Startdatum</dt>
              <dd>{formatDate(deal.startDate)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Einddatum</dt>
              <dd>{formatDate(deal.endDate)}</dd>
            </div>
            {deal.description ? (
              <div className="sm:col-span-4">
                <dt className="text-slate-500">Omschrijving</dt>
                <dd className="whitespace-pre-line">{deal.description}</dd>
              </div>
            ) : null}
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Meetings</CardTitle>
          <Link
            href={`/meetings/nieuw?companyId=${deal.companyId}&dealId=${deal.id}`}
            className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50"
          >
            + Meetingverslag
          </Link>
        </CardHeader>
        <CardBody className="py-1">
          <MeetingRows meetings={deal.meetings} empty="Nog geen meetingverslagen voor dit traject." />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uren</CardTitle>
          <TimeEntryDialog
            companies={companies}
            action={createTimeEntry}
            trigger={{ label: "+ Uren" }}
            title="Uren registreren"
            defaults={{ companyId: deal.companyId, dealId: deal.id }}
          />
        </CardHeader>
        <CardBody>
          <p className="mb-3 text-sm">
            <span className="text-slate-500">Totaal: </span>
            <strong>{formatHours(hours)}</strong> ({formatEuro(amount)})
          </p>
          {deal.timeEntries.length === 0 ? (
            <p className="text-sm text-slate-500">Nog geen uren op dit traject.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {deal.timeEntries.map((e) => (
                <li key={e.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {formatDate(e.date)}
                    {e.description ? <span className="text-slate-500"> · {e.description}</span> : null}
                  </span>
                  <span className="shrink-0 text-slate-700">
                    {formatHours(e.hours)} · {formatEuro(e.hours * e.rateUsed)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Opvolgacties</CardTitle></CardHeader>
        <CardBody className="py-1">
          {tasks.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">Geen taken bij dit traject.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <TaskRow key={t.id} task={t} companies={companies} />
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Notities</CardTitle></CardHeader>
        <CardBody>
          {deal.activities.length === 0 ? (
            <p className="text-sm text-slate-500">Geen notities bij dit traject.</p>
          ) : (
            <ul className="space-y-4">
              {deal.activities.map((a) => (
                <li key={a.id} className="border-l-2 border-slate-200 pl-4">
                  <p className="text-xs text-slate-500">
                    {formatDate(a.date)} · <Badge>{ACTIVITY_KIND_LABEL[a.kind as ActivityKind]}</Badge>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{a.text}</p>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
