import Link from "next/link";
import { prisma } from "@/lib/db";
import { getFormCompanies } from "@/lib/options";
import { currentMonthStr, monthLabel, monthRange, storedDateStr, todayStr } from "@/lib/dates";
import { formatDate, formatEuro, formatHours } from "@/lib/format";
import { ACTIVITY_KIND_LABEL, type ActivityKind } from "@/lib/labels";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { TimeEntryDialog } from "@/components/forms/TimeEntryDialog";
import { ActivityDialog } from "@/components/forms/ActivityDialog";
import { TaskDialog } from "@/components/forms/TaskDialog";
import { TaskRow, type TaskItem } from "@/components/tasks/TaskRow";
import { createTimeEntry } from "@/actions/time-entries";
import { createActivity } from "@/actions/activities";
import { createTask } from "@/actions/tasks";

export const dynamic = "force-dynamic";

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "danger" }) {
  return (
    <Card>
      <CardBody>
        <p className="text-xs text-slate-500">{label}</p>
        <p className={`mt-1 text-2xl font-semibold ${tone === "danger" ? "text-red-600" : ""}`}>{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-slate-500">{sub}</p> : null}
      </CardBody>
    </Card>
  );
}

export default async function Dashboard() {
  const month = currentMonthStr();
  const range = monthRange(month)!;
  const today = todayStr();

  const [companies, monthEntries, openTasks, quotes, notes] = await Promise.all([
    getFormCompanies(),
    prisma.timeEntry.findMany({ where: { date: range } }),
    prisma.task.findMany({
      where: { done: false },
      include: { company: true, contact: true, deal: true },
    }),
    prisma.deal.findMany({ where: { stage: "QUOTE" } }),
    prisma.activity.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 6,
      include: { company: true },
    }),
  ]);

  const hours = monthEntries.reduce((s, e) => s + e.hours, 0);
  const amount = monthEntries.reduce((s, e) => s + e.hours * e.rateUsed, 0);
  const items: TaskItem[] = openTasks
    .map((t) => ({
      id: t.id,
      title: t.title,
      done: t.done,
      deadline: storedDateStr(t.deadline),
      companyId: t.companyId,
      companyName: t.company?.name ?? null,
      contactId: t.contactId,
      contactName: t.contact?.name ?? null,
      dealId: t.dealId,
      dealTitle: t.deal?.title ?? null,
    }))
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  const overdue = items.filter((t) => t.deadline && t.deadline < today).length;
  const quoteValue = quotes.reduce((s, d) => s + (d.value ?? 0), 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Overzicht</h1>

      <div className="flex flex-wrap gap-2">
        {companies.length > 0 ? (
          <>
            <TimeEntryDialog companies={companies} action={createTimeEntry} trigger={{ label: "+ Uren", variant: "primary" }} title="Uren registreren" />
            <ActivityDialog companies={companies} action={createActivity} trigger={{ label: "+ Notitie", variant: "primary" }} title="Nieuwe notitie" />
          </>
        ) : null}
        <TaskDialog companies={companies} action={createTask} trigger={{ label: "+ Taak", variant: "primary" }} title="Nieuwe taak" />
        <Link
          href="/meetings/nieuw"
          className="inline-flex h-8 items-center rounded-md bg-[color:var(--accent)] px-3 text-sm font-medium text-white hover:bg-teal-800"
        >
          + Meetingverslag
        </Link>
        <Link
          href="/klanten/nieuw"
          className="inline-flex h-8 items-center rounded-md bg-[color:var(--accent)] px-3 text-sm font-medium text-white hover:bg-teal-800"
        >
          + Klant
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={`Uren in ${monthLabel(month)}`} value={formatHours(hours)} sub={formatEuro(amount)} />
        <Stat label="Openstaande opvolgacties" value={String(items.length)} />
        <Stat label="Te late opvolgacties" value={String(overdue)} tone={overdue > 0 ? "danger" : undefined} />
        <Stat
          label="Openstaande offertes"
          value={String(quotes.length)}
          sub={`Totale waarde ${formatEuro(quoteValue)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Komende opvolgacties</CardTitle>
            <Link href="/taken" className="text-xs text-teal-700 hover:underline">Alle taken</Link>
          </CardHeader>
          <CardBody className="py-1">
            {items.length === 0 ? (
              <p className="py-3 text-sm text-slate-400">Geen openstaande taken.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.slice(0, 8).map((t) => (
                  <TaskRow key={t.id} task={t} companies={companies} compact overdue={!!t.deadline && t.deadline < today} />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recente notities</CardTitle>
            <Link href="/klanten" className="text-xs text-teal-700 hover:underline">Klanten</Link>
          </CardHeader>
          <CardBody className="py-1">
            {notes.length === 0 ? (
              <p className="py-3 text-sm text-slate-400">Nog geen notities.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notes.map((n) => (
                  <li key={n.id} className="py-3">
                    <p className="text-xs text-slate-500">
                      {formatDate(n.date)} · <Badge>{ACTIVITY_KIND_LABEL[n.kind as ActivityKind]}</Badge> ·{" "}
                      <Link href={`/klanten/${n.companyId}`} className="hover:underline">{n.company.name}</Link>
                    </p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-slate-800">{n.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
