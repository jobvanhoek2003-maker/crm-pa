import { prisma } from "@/lib/db";

export type FormCompany = {
  id: string;
  name: string;
  address: string | null;
  departments: { id: string; name: string }[];
  contacts: { id: string; name: string }[];
  deals: { id: string; title: string }[];
};

// Klanten met hun afdelingen, contactpersonen en trajecten voor de
// afhankelijke keuzelijsten in formulieren.
export async function getFormCompanies(): Promise<FormCompany[]> {
  return prisma.company.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      address: true,
      departments: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      contacts: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      deals: { select: { id: true, title: true }, orderBy: { title: "asc" } },
    },
  });
}
