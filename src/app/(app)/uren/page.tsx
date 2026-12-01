import { getFormCompanies } from "@/lib/options";
import { getEntries, parseFilter, amountOf } from "@/lib/time";
import { monthLabel, recentMonths, storedDateStr } from "@/lib/dates";
import { formatDate, formatEuro, formatHours } from "@/lib/format";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { TimeEntryDialog } from "@/components/forms/TimeEntryDialog";
import { UrenFilters } from "@/components/time/UrenFilters";
import { createTimeEntry, updateTimeEntry, deleteTimeEntry } from "@/actions/time-entries";

export const dynamic = "force-dynamic";

type Total = { name: string; hours: number; amount: number };

function addTo(map: Map<string, Total>, key: string, name: string, hours: number, amount: number) {
  const t = map.get(key) ?? { name, hours: 0, amount: 0 };
  t.hours += hours;
  t.amount += amount;
  map.set(key, t);
}

export default async function UrenPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; company?: string }>;
}) {
  const filter = parseFilter(await searchParams);
  const [entries, companies] = await Promise.all([getEntries(filter), getFormCompanies()]);

  const byCompany = new Map<string, Total>();
  const byDeal = new Map<string, Total>();
  let hours = 0;
  let amount = 0;
  for (const e of entries) {
    const a = amountOf(e);
    hours += e.hours;
    amount += a;
    addTo(byCompany, e.companyId, e.company.name, e.hours, a);
    addTo(byDeal, e.dealId ?? `none-${e.companyId}`, e.deal ? `${e.deal.title} (${e.company.name})` : `Zonder traject (${e.company.name})`, e.hours, a);
  }

  const months = [...new Set([...recentMonths(12), ...(filter.month !== "all" ? [filter.month] : [])])]
    .sort()
    .reverse()
    .map((m) => ({ value: m, label: monthLabel(m) }));
  const exportQs = new URLSearchParams({ month: filter.month, ...(filter.company ? { company: filter.company } : {}) });

  const totalTable = (title: string, map: Map<string, Total>) => (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardBody className="py-1">
        {map.size === 0 ? (
          <p className="py-3 text-sm text-slate-400">Geen uren.</p>
        ) : (
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {[...map.values()].sort((a, b) => b.amount - a.amount).map((t) => (
                <tr key={t.name}>
                  <td className="py-2 pr-2">{t.name}</td>
                  <td className="py-2 text-right text-slate-600">{formatHours(t.hours)}</td>
                  <td className="py-2 pl-3 text-right font-medium">{formatEuro(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardBody>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Uren</h1>
        <div className="flex gap-2">
          <a
            href={`/uren/export?${exportQs}`}
            className="inline-flex h-10 items-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium hover:bg-slate-50"
          >
            Exporteer CSV
          </a>
          <TimeEntryDialog
            companies={companies}
            action={createTimeEntry}
            trigger={{ label: "+ Uren", variant: "primary" }}
            title="Uren registreren"
            defaults={{ companyId: filter.company }}
          />
        </div>
      </div>

      <UrenFilters
        month={filter.month}
        company={filter.company}
        months={months}
        companies={companies.map((c) => ({ id: c.id, name: c.name }))}
      />

      <Card>
        <CardBody className="flex flex-wrap gap-x-10 gap-y-2">
          <div>
            <p className="text-xs text-slate-500">Totaal uren</p>
            <p className="text-xl font-semibold">{formatHours(hours)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Totaal bedrag</p>
            <p className="text-xl font-semibold">{formatEuro(amount)}</p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="py-1">
          {entries.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Geen uren voor deze selectie.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {entries.map((e) => (
                <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium text-slate-900">
                      {formatDate(e.date)} · {e.company.name}
                      {e.deal ? <span className="font-normal text-slate-500"> · {e.deal.title}</span> : null}
                    </p>
                    {e.description ? <p className="text-slate-600">{e.description}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-sm">
                    <span className="text-slate-600">{formatHours(e.hours)}</span>
                    <span className="w-24 text-right font-medium">{formatEuro(amountOf(e))}</span>
                    <TimeEntryDialog
                      companies={companies}
                      action={updateTimeEntry.bind(null, e.id)}
                      trigger={{ label: "Bewerken", variant: "ghost" }}
                      title="Uren bewerken"
                      defaults={{
                        date: storedDateStr(e.date),
                        hours: e.hours,
                        description: e.description,
                        companyId: e.companyId,
                        dealId: e.dealId,
                      }}
                    />
                    <ConfirmForm action={deleteTimeEntry} hidden={{ id: e.id }} message="Deze urenregistratie verwijderen?" variant="ghost">
                      Verwijderen
                    </ConfirmForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {totalTable("Totaal per klant", byCompany)}
        {totalTable("Totaal per traject", byDeal)}
      </div>
    </div>
  );
}
