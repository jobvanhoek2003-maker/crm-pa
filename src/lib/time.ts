import { prisma } from "@/lib/db";
import { currentMonthStr, monthRange } from "@/lib/dates";

export type UrenFilter = { month: string; company: string };

export function parseFilter(sp: { month?: string; company?: string }): UrenFilter {
  const month = sp.month === "all" ? "all" : monthRange(sp.month ?? "") ? sp.month! : currentMonthStr();
  return { month, company: sp.company ?? "" };
}

export async function getEntries(f: UrenFilter) {
  const range = f.month === "all" ? null : monthRange(f.month);
  return prisma.timeEntry.findMany({
    where: {
      ...(range ? { date: range } : {}),
      ...(f.company ? { companyId: f.company } : {}),
    },
    include: { company: true, deal: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
}

export const amountOf = (e: { hours: number; rateUsed: number }) => e.hours * e.rateUsed;

// Tarief-snapshot: traject-tarief gaat boven het standaardtarief van de klant.
export async function resolveRate(companyId: string, dealId?: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return null;
  let rate = company.defaultHourlyRate;
  let validDealId: string | null = null;
  if (dealId) {
    const deal = await prisma.deal.findUnique({ where: { id: dealId } });
    if (deal && deal.companyId === companyId) {
      validDealId = deal.id;
      if (deal.hourlyRate != null) rate = deal.hourlyRate;
    }
  }
  return { rate, dealId: validDealId };
}
