import Link from "next/link";
import { formatDate } from "@/lib/format";
import { durationMinutes, formatDuration } from "@/lib/meetings";
import { Badge } from "@/components/ui/Badge";
import { MeetingBadge } from "./MeetingBadge";

type Row = {
  id: string;
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  form: string;
  isDraft: boolean;
};

// Compacte lijst met meetings (voor klant- en trajectpagina).
export function MeetingRows({ meetings, empty }: { meetings: Row[]; empty: string }) {
  if (meetings.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {meetings.map((m) => (
        <li key={m.id}>
          <Link href={`/meetings/${m.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50">
            <div>
              <p className="text-sm font-medium text-slate-900">{m.title}</p>
              <p className="text-xs text-slate-500">
                {formatDate(m.date)}, {m.startTime}–{m.endTime} ({formatDuration(durationMinutes(m.startTime, m.endTime))})
              </p>
            </div>
            <div className="flex items-center gap-2">
              {m.isDraft ? <Badge tone="warn">Concept</Badge> : null}
              <MeetingBadge form={m.form} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
