import { formatDate } from "@/lib/format";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { TaskDialog } from "@/components/forms/TaskDialog";
import { TaskCheck } from "./TaskCheck";
import { deleteTask, updateTask } from "@/actions/tasks";
import type { FormCompany } from "@/lib/options";

export type TaskItem = {
  id: string;
  title: string;
  done: boolean;
  deadline: string | null;
  companyId: string | null;
  companyName: string | null;
  contactId: string | null;
  contactName: string | null;
  dealId: string | null;
  dealTitle: string | null;
};

export function TaskRow({
  task,
  companies,
  overdue,
  compact,
}: {
  task: TaskItem;
  companies: FormCompany[];
  overdue?: boolean;
  compact?: boolean;
}) {
  const links = [task.companyName, task.contactName, task.dealTitle].filter(Boolean).join(" · ");
  return (
    <li className="flex items-start gap-3 py-3">
      <TaskCheck id={task.id} done={task.done} title={task.title} />
      <div className="min-w-0 flex-1">
        <p className={task.done ? "text-sm text-slate-400 line-through" : "text-sm font-medium text-slate-900"}>
          {task.title}
        </p>
        <p className="text-xs text-slate-500">
          {task.deadline ? (
            <span className={overdue ? "font-medium text-red-600" : ""}>{formatDate(task.deadline)}</span>
          ) : (
            "Geen deadline"
          )}
          {links ? ` · ${links}` : ""}
        </p>
      </div>
      {compact ? null : (
        <div className="flex shrink-0 gap-1">
          <TaskDialog
            companies={companies}
            action={updateTask.bind(null, task.id)}
            trigger={{ label: "Bewerken", variant: "ghost" }}
            title="Taak bewerken"
            defaults={task}
          />
          <ConfirmForm action={deleteTask} hidden={{ id: task.id }} message={`Taak "${task.title}" verwijderen?`} variant="ghost">
            Verwijderen
          </ConfirmForm>
        </div>
      )}
    </li>
  );
}
