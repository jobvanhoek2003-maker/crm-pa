import Link from "next/link";
import { prisma } from "@/lib/db";
import { Card, CardBody } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

// Tijdelijk overzicht; het echte dashboard komt in stap 6.
export default async function Home() {
  const companyCount = await prisma.company.count();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Overzicht</h1>
      <Card>
        <CardBody className="space-y-2 text-sm text-slate-600">
          <p>
            Het dashboard met uren, taken en offertes komt in een latere stap.
          </p>
          <p>
            Je hebt nu <strong>{companyCount}</strong>{" "}
            {companyCount === 1 ? "klant" : "klanten"}.{" "}
            <Link href="/klanten" className="text-teal-700 underline">
              Naar klanten
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
