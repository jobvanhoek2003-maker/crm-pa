import { CompanyForm } from "@/components/forms/CompanyForm";
import { Card, CardBody } from "@/components/ui/Card";
import { createCompany } from "@/actions/companies";

export default function NieuweKlantPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nieuwe klant</h1>
      <Card>
        <CardBody>
          <CompanyForm
            action={createCompany}
            cancelHref="/klanten"
            submitLabel="Klant opslaan"
          />
        </CardBody>
      </Card>
    </div>
  );
}
