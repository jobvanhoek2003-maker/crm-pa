import { prisma } from "@/lib/db";
import { Board, type DealCard } from "@/components/deals/Board";
import { DealDialog } from "@/components/forms/DealDialog";
import { createDeal } from "@/actions/deals";
import type { DealStage } from "@/lib/labels";

export const dynamic = "force-dynamic";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export default async function TrajectenPage() {
  const [deals, companies, hours] = await Promise.all([
    prisma.deal.findMany({
      orderBy: { createdAt: "desc" },
      include: { company: true, department: true },
    }),
    prisma.company.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, departments: { select: { id: true, name: true }, orderBy: { name: "asc" } } },
    }),
    prisma.timeEntry.groupBy({
      by: ["dealId"],
      where: { dealId: { not: null } },
      _sum: { hours: true },
    }),
  ]);
  const hoursByDeal = new Map(hours.map((h) => [h.dealId, h._sum.hours ?? 0]));

  const cards: DealCard[] = deals.map((d) => ({
    id: d.id,
    title: d.title,
    stage: d.stage as DealStage,
    companyId: d.companyId,
    companyName: d.company.name,
    departmentId: d.departmentId,
    departmentName: d.department?.name ?? null,
    value: d.value,
    hourlyRate: d.hourlyRate,
    startDate: iso(d.startDate),
    endDate: iso(d.endDate),
    description: d.description,
    hours: hoursByDeal.get(d.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Trajecten</h1>
        {companies.length > 0 ? (
          <DealDialog
            companies={companies}
            action={createDeal}
            trigger={{ label: "+ Traject", variant: "primary" }}
            title="Nieuw traject"
          />
        ) : (
          <p className="text-sm text-slate-500">Maak eerst een klant aan.</p>
        )}
      </div>
      <Board deals={cards} companies={companies} />
    </div>
  );
}
