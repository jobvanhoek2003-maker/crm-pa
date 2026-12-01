import Link from "next/link";
import { prisma } from "@/lib/db";
import { CompanyList } from "@/components/companies/CompanyList";

export const dynamic = "force-dynamic";

export default async function KlantenPage() {
  const companies = await prisma.company.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { departments: true, contacts: true, deals: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Klanten</h1>
        <Link
          href="/klanten/nieuw"
          className="inline-flex h-10 items-center rounded-md bg-[color:var(--accent)] px-4 text-sm font-medium text-white hover:bg-teal-800"
        >
          + Klant
        </Link>
      </div>
      <CompanyList
        companies={companies.map((c) => ({
          id: c.id,
          name: c.name,
          website: c.website,
          address: c.address,
          defaultHourlyRate: c.defaultHourlyRate,
          departmentCount: c._count.departments,
          contactCount: c._count.contacts,
          dealCount: c._count.deals,
        }))}
      />
    </div>
  );
}
