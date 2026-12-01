import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CompanyForm } from "@/components/forms/CompanyForm";
import { Card, CardBody } from "@/components/ui/Card";
import { updateCompany } from "@/actions/companies";

export const dynamic = "force-dynamic";

export default async function KlantBewerkenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        {company.name} bewerken
      </h1>
      <Card>
        <CardBody>
          <CompanyForm
            action={updateCompany.bind(null, company.id)}
            cancelHref={`/klanten/${company.id}`}
            submitLabel="Wijzigingen opslaan"
            defaults={{
              name: company.name,
              website: company.website,
              address: company.address,
              defaultHourlyRate: company.defaultHourlyRate,
              notes: company.notes,
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
