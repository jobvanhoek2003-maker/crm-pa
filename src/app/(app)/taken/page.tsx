import { prisma } from "@/lib/db";
import { getFormCompanies } from "@/lib/options";
import { endOfWeekStr, storedDateStr, todayStr } from "@/lib/dates";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { TaskDialog } from "@/components/forms/TaskDialog";
import { TaskRow, type TaskItem } from "@/components/tasks/TaskRow";
import { createTask } from "@/actions/tasks";

export const dynamic = "force-dynamic";

export default async function TakenPage() {
  const [tasks, companies] = await Promise.all([
    prisma.task.findMany({
      include: { company: true, contact: true, deal: true },
      orderBy: [{ deadline: "asc" }, { createdAt: "asc" }],
    }),
    getFormCompanies(),
  ]);

  const items: TaskItem[] = tasks.map((t) => ({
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
  }));

  const today = todayStr();
  const week = endOfWeekStr();
  const open = items.filter((t) => !t.done);
  const groups = [
    { title: "Te laat", overdue: true, list: open.filter((t) => t.deadline && t.deadline < today) },
    { title: "Vandaag", list: open.filter((t) => t.deadline === today) },
    { title: "Deze week", list: open.filter((t) => t.deadline && t.deadline > today && t.deadline <= week) },
    { title: "Later", list: open.filter((t) => !t.deadline || t.deadline > week) },
  ];
  const done = items.filter((t) => t.done);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Taken</h1>
        <TaskDialog companies={companies} action={createTask} trigger={{ label: "+ Taak", variant: "primary" }} title="Nieuwe taak" />
      </div>

      {groups.map((g) => (
        <Card key={g.title}>
          <CardHeader>
            <CardTitle className={g.overdue && g.list.length ? "text-red-600" : ""}>
              {g.title} <span className="font-normal text-slate-500">({g.list.length})</span>
            </CardTitle>
          </CardHeader>
          <CardBody className="py-1">
            {g.list.length === 0 ? (
              <p className="py-3 text-sm text-slate-400">Niets te doen.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {g.list.map((t) => (
                  <TaskRow key={t.id} task={t} companies={companies} overdue={g.overdue} />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      ))}

      <details className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <summary className="cursor-pointer px-5 py-3 text-sm font-semibold">
          Afgerond <span className="font-normal text-slate-500">({done.length})</span>
        </summary>
        <div className="border-t border-slate-200 px-5 py-1">
          {done.length === 0 ? (
            <p className="py-3 text-sm text-slate-400">Nog niets afgerond.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {done.map((t) => (
                <TaskRow key={t.id} task={t} companies={companies} />
              ))}
            </ul>
          )}
        </div>
      </details>
    </div>
  );
}
