import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatEuro } from "@/lib/format";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Badge } from "@/components/ui/Badge";
import { DealDialog } from "@/components/forms/DealDialog";
import { createDeal } from "@/actions/deals";
import { ActivityDialog } from "@/components/forms/ActivityDialog";
import { TaskDialog } from "@/components/forms/TaskDialog";
import { TaskRow, type TaskItem } from "@/components/tasks/TaskRow";
import { createActivity, updateActivity, deleteActivity } from "@/actions/activities";
import { createTask } from "@/actions/tasks";
import { getFormCompanies } from "@/lib/options";
import { storedDateStr, todayStr } from "@/lib/dates";
import { ACTIVITY_KIND_LABEL, type ActivityKind } from "@/lib/labels";
import { formatDate, formatEuro as euro, formatHours } from "@/lib/format";
import { TimeEntryDialog } from "@/components/forms/TimeEntryDialog";
import { createTimeEntry, updateTimeEntry, deleteTimeEntry } from "@/actions/time-entries";
import { currentMonthStr } from "@/lib/dates";
import { ActionItemCheck } from "@/components/meetings/ActionItemCheck";
import { assigneeLabel } from "@/lib/meetings";
import { MeetingRows } from "@/components/meetings/MeetingRows";
import { DEAL_STAGE_LABEL, type DealStage } from "@/lib/labels";
import { DepartmentDialog } from "@/components/forms/DepartmentDialog";
import { ContactDialog } from "@/components/forms/ContactDialog";
import { createDepartment, updateDepartment, deleteDepartment } from "@/actions/departments";
import { createContact, updateContact, deleteContact } from "@/actions/contacts";
import { deleteCompany } from "@/actions/companies";

export const dynamic = "force-dynamic";

type ContactRow = {
  id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  departmentId: string | null;
};

export default async function KlantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      departments: { orderBy: { name: "asc" } },
      contacts: { orderBy: { name: "asc" } },
      deals: { orderBy: { createdAt: "desc" }, include: { department: true } },
      tasks: { include: { contact: true, deal: true }, orderBy: [{ done: "asc" }, { deadline: "asc" }] },
      timeEntries: { include: { deal: true }, orderBy: { date: "desc" } },
      meetings: { orderBy: [{ date: "desc" }, { startTime: "desc" }] },
      activities: { include: { contact: true, deal: true, department: true }, orderBy: { date: "desc" } },
    },
  });
  if (!company) notFound();
  const formCompanies = await getFormCompanies();
  const waiting = await prisma.meetingActionItem.findMany({
    where: { assignee: { in: ["CLIENT", "CONTACT"] }, done: false, meeting: { companyId: company.id, isDraft: false } },
    include: { meeting: true, contact: true },
    orderBy: [{ deadline: "asc" }, { position: "asc" }],
  });
  const today = todayStr();
  const month = currentMonthStr();
  const sumHours = (list: { hours: number }[]) => list.reduce((s, e) => s + e.hours, 0);
  const sumAmount = (list: { hours: number; rateUsed: number }[]) => list.reduce((s, e) => s + e.hours * e.rateUsed, 0);
  const monthEntries = company.timeEntries.filter((e) => storedDateStr(e.date)?.startsWith(month));
  const timeline = [
    ...company.activities.map((a) => ({ type: "activity" as const, date: a.date, a })),
    ...company.timeEntries.map((e) => ({ type: "time" as const, date: e.date, e })),
  ].sort((x, y) => y.date.getTime() - x.date.getTime());
  const taskItems: TaskItem[] = company.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    done: t.done,
    deadline: storedDateStr(t.deadline),
    companyId: t.companyId,
    companyName: null,
    contactId: t.contactId,
    contactName: t.contact?.name ?? null,
    dealId: t.dealId,
    dealTitle: t.deal?.title ?? null,
  }));

  const departments = company.departments.map((d) => ({ id: d.id, name: d.name }));
  const contactsByDept = new Map<string | null, ContactRow[]>();
  for (const c of company.contacts) {
    const key = c.departmentId ?? null;
    const list = contactsByDept.get(key) ?? [];
    list.push(c);
    contactsByDept.set(key, list);
  }
  const loose = contactsByDept.get(null) ?? [];

  function contactDialog(c: ContactRow) {
    return (
      <ContactDialog
        companyId={company!.id}
        departments={departments}
        action={updateContact.bind(null, c.id)}
        trigger={{ label: "Bewerken", variant: "ghost" }}
        title="Contactpersoon bewerken"
        defaults={c}
      />
    );
  }

  function contactRow(c: ContactRow) {
    return (
      <li
        key={c.id}
        id={`contact-${c.id}`}
        className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="min-w-0 text-sm">
          <p className="font-medium text-slate-900">
            {c.name}
            {c.role ? (
              <span className="font-normal text-slate-500"> · {c.role}</span>
            ) : null}
          </p>
          <p className="flex flex-wrap gap-x-4 text-slate-600">
            {c.email ? (
              <a className="hover:underline" href={`mailto:${c.email}`}>
                {c.email}
              </a>
            ) : null}
            {c.phone ? (
              <a className="hover:underline" href={`tel:${c.phone}`}>
                {c.phone}
              </a>
            ) : null}
          </p>
          {c.notes ? (
            <p className="mt-1 whitespace-pre-line text-xs text-slate-500">
              {c.notes}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-1">
          {contactDialog(c)}
          <ConfirmForm
            action={deleteContact}
            hidden={{ id: c.id, companyId: company!.id }}
            message={`Contactpersoon "${c.name}" verwijderen?`}
            variant="ghost"
          >
            Verwijderen
          </ConfirmForm>
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/klanten" className="text-sm text-slate-500 hover:text-slate-900">
          ← Alle klanten
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{company.name}</h1>
          <div className="flex gap-2">
            <Link
              href={`/klanten/${company.id}/bewerken`}
              className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50"
            >
              Bewerken
            </Link>
            <ConfirmForm
              action={deleteCompany}
              hidden={{ id: company.id }}
              message={`Let op: als je "${company.name}" verwijdert, worden ook alle gekoppelde afdelingen, contactpersonen, trajecten, taken, notities en uren permanent verwijderd. Dit kan niet ongedaan worden gemaakt.\n\nWeet je het zeker?`}
            >
              Verwijderen
            </ConfirmForm>
          </div>
        </div>
      </div>

      <Card>
        <CardBody>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Website</dt>
              <dd>
                {company.website ? (
                  <a
                    href={
                      /^https?:\/\//i.test(company.website)
                        ? company.website
                        : `https://${company.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-700 hover:underline"
                  >
                    {company.website}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Standaard uurtarief</dt>
              <dd>{formatEuro(company.defaultHourlyRate)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Adres</dt>
              <dd className="whitespace-pre-line">{company.address || "—"}</dd>
            </div>
            {company.notes ? (
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Notities</dt>
                <dd className="whitespace-pre-line">{company.notes}</dd>
              </div>
            ) : null}
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trajecten</CardTitle>
          <DealDialog
            companies={[{ id: company.id, name: company.name, departments }]}
            action={createDeal}
            trigger={{ label: "+ Traject" }}
            title="Nieuw traject"
            defaults={{ companyId: company.id }}
          />
        </CardHeader>
        <CardBody>
          {company.deals.length === 0 ? (
            <p className="text-sm text-slate-500">Nog geen trajecten.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {company.deals.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">
                      <Link href={`/trajecten/${d.id}`} className="hover:underline">
                        {d.title}
                      </Link>
                    </p>
                    {d.department ? (
                      <p className="text-xs text-slate-500">{d.department.name}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-600">{formatEuro(d.value)}</span>
                    <Badge tone="accent">{DEAL_STAGE_LABEL[d.stage as DealStage]}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {waiting.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>Wacht op klant</CardTitle></CardHeader>
          <CardBody className="py-1">
            <ul className="divide-y divide-slate-100">
              {waiting.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-3 text-sm">
                  <ActionItemCheck id={a.id} done={a.done} title={a.description} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{a.description}</p>
                    <p className="text-xs text-slate-500">
                      {assigneeLabel(a)} · {a.deadline ? `deadline ${formatDate(a.deadline)}` : "geen deadline"} ·{" "}
                      <Link href={`/meetings/${a.meetingId}`} className="text-teal-700 hover:underline">{a.meeting.title}</Link>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Meetings</CardTitle>
          <Link
            href={`/meetings/nieuw?companyId=${company.id}`}
            className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium hover:bg-slate-50"
          >
            + Meetingverslag
          </Link>
        </CardHeader>
        <CardBody className="py-1">
          <MeetingRows meetings={company.meetings} empty="Nog geen meetingverslagen voor deze klant." />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Afdelingen en contactpersonen</CardTitle>
          <div className="flex gap-2">
            <DepartmentDialog
              companyId={company.id}
              action={createDepartment}
              trigger={{ label: "+ Afdeling" }}
              title="Nieuwe afdeling"
            />
            <ContactDialog
              companyId={company.id}
              departments={departments}
              action={createContact}
              trigger={{ label: "+ Contactpersoon" }}
              title="Nieuwe contactpersoon"
            />
          </div>
        </CardHeader>
        <CardBody className="space-y-6">
          {company.departments.length === 0 && loose.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nog geen afdelingen of contactpersonen.
            </p>
          ) : null}

          {company.departments.map((d) => {
            const contacts = contactsByDept.get(d.id) ?? [];
            return (
              <section key={d.id} id={`afdeling-${d.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2">
                  <div>
                    <h3 className="font-medium text-slate-900">{d.name}</h3>
                    {d.description ? (
                      <p className="text-sm text-slate-500">{d.description}</p>
                    ) : null}
                  </div>
                  <div className="flex gap-1">
                    <DepartmentDialog
                      companyId={company.id}
                      action={updateDepartment.bind(null, d.id)}
                      trigger={{ label: "Bewerken", variant: "ghost" }}
                      title="Afdeling bewerken"
                      defaults={{ name: d.name, description: d.description }}
                    />
                    <ConfirmForm
                      action={deleteDepartment}
                      hidden={{ id: d.id, companyId: company.id }}
                      message={`Afdeling "${d.name}" verwijderen? De contactpersonen en trajecten blijven bestaan, maar horen dan bij geen afdeling.`}
                      variant="ghost"
                    >
                      Verwijderen
                    </ConfirmForm>
                  </div>
                </div>
                {contacts.length === 0 ? (
                  <p className="py-3 text-sm text-slate-400">
                    Geen contactpersonen bij deze afdeling.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {contacts.map(contactRow)}
                  </ul>
                )}
              </section>
            );
          })}

          {loose.length > 0 ? (
            <section>
              <div className="border-b border-slate-200 pb-2">
                <h3 className="font-medium text-slate-900">Zonder afdeling</h3>
              </div>
              <ul className="divide-y divide-slate-100">{loose.map(contactRow)}</ul>
            </section>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Opvolgacties</CardTitle>
          <TaskDialog
            companies={formCompanies}
            action={createTask}
            trigger={{ label: "+ Taak" }}
            title="Nieuwe taak"
            defaults={{ companyId: company.id }}
          />
        </CardHeader>
        <CardBody className="py-1">
          {taskItems.length === 0 ? (
            <p className="py-3 text-sm text-slate-500">Nog geen taken.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {taskItems.map((t) => (
                <TaskRow key={t.id} task={t} companies={formCompanies} overdue={!t.done && !!t.deadline && t.deadline < today} />
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tijdlijn</CardTitle>
          <div className="flex gap-2">
          <ActivityDialog
            companies={formCompanies}
            action={createActivity}
            trigger={{ label: "+ Notitie" }}
            title="Nieuwe notitie"
            defaults={{ companyId: company.id }}
          />
          <TimeEntryDialog
            companies={formCompanies}
            action={createTimeEntry}
            trigger={{ label: "+ Uren" }}
            title="Uren registreren"
            defaults={{ companyId: company.id }}
          />
          </div>
        </CardHeader>
        <CardBody>
          <div className="mb-4 flex flex-wrap gap-x-10 gap-y-1 text-sm">
            <p>
              <span className="text-slate-500">Uren totaal: </span>
              <strong>{formatHours(sumHours(company.timeEntries))}</strong> ({euro(sumAmount(company.timeEntries))})
            </p>
            <p>
              <span className="text-slate-500">Deze maand: </span>
              <strong>{formatHours(sumHours(monthEntries))}</strong> ({euro(sumAmount(monthEntries))})
            </p>
          </div>
          {timeline.length === 0 ? (
            <p className="text-sm text-slate-500">Nog geen notities of uren.</p>
          ) : (
            <ul className="space-y-4">
              {timeline.map((item) => item.type === "time" ? (
                <li key={item.e.id} className="border-l-2 border-teal-300 pl-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-800">
                      <span className="text-xs text-slate-500">{formatDate(item.e.date)} · </span>
                      <Badge tone="accent">Uren</Badge>{" "}
                      <strong>{formatHours(item.e.hours)}</strong> ({euro(item.e.hours * item.e.rateUsed)})
                      {item.e.deal ? <span className="text-slate-500"> · {item.e.deal.title}</span> : null}
                      {item.e.description ? <span className="text-slate-600"> — {item.e.description}</span> : null}
                    </p>
                    <div className="flex gap-1">
                      <TimeEntryDialog
                        companies={formCompanies}
                        action={updateTimeEntry.bind(null, item.e.id)}
                        trigger={{ label: "Bewerken", variant: "ghost" }}
                        title="Uren bewerken"
                        defaults={{
                          date: storedDateStr(item.e.date),
                          hours: item.e.hours,
                          description: item.e.description,
                          companyId: item.e.companyId,
                          dealId: item.e.dealId,
                        }}
                      />
                      <ConfirmForm action={deleteTimeEntry} hidden={{ id: item.e.id }} message="Deze urenregistratie verwijderen?" variant="ghost">
                        Verwijderen
                      </ConfirmForm>
                    </div>
                  </div>
                </li>
              ) : (() => { const a = item.a; return (
                <li key={a.id} id={`notitie-${a.id}`} className="border-l-2 border-slate-200 pl-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      {formatDate(a.date)} · <Badge>{ACTIVITY_KIND_LABEL[a.kind as ActivityKind]}</Badge>
                      {[a.department?.name, a.contact?.name, a.deal?.title].filter(Boolean).map((x) => ` · ${x}`)}
                    </p>
                    <div className="flex gap-1">
                      <ActivityDialog
                        companies={formCompanies}
                        action={updateActivity.bind(null, a.id)}
                        trigger={{ label: "Bewerken", variant: "ghost" }}
                        title="Notitie bewerken"
                        defaults={{
                          date: storedDateStr(a.date),
                          kind: a.kind,
                          text: a.text,
                          companyId: a.companyId,
                          departmentId: a.departmentId,
                          contactId: a.contactId,
                          dealId: a.dealId,
                        }}
                      />
                      <ConfirmForm action={deleteActivity} hidden={{ id: a.id }} message="Deze notitie verwijderen?" variant="ghost">
                        Verwijderen
                      </ConfirmForm>
                    </div>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{a.text}</p>
                </li>
              ); })())}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
