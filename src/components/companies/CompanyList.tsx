"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { formatEuro } from "@/lib/format";

export type CompanyRow = {
  id: string;
  name: string;
  website: string | null;
  address: string | null;
  defaultHourlyRate: number;
  departmentCount: number;
  contactCount: number;
  dealCount: number;
};

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function CompanyList({ companies }: { companies: CompanyRow[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? companies.filter((c) =>
        [c.name, c.website, c.address].some((v) => v?.toLowerCase().includes(q))
      )
    : companies;

  return (
    <div className="space-y-4">
      <Input
        type="search"
        placeholder="Zoek op naam, website of adres…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Zoek klanten"
      />
      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          {companies.length === 0
            ? "Nog geen klanten. Voeg je eerste klant toe."
            : "Geen klanten gevonden voor deze zoekopdracht."}
        </Card>
      ) : (
        <Card className="divide-y divide-slate-200">
          {filtered.map((c) => (
            <Link
              key={c.id}
              href={`/klanten/${c.id}`}
              className="flex flex-col gap-1 px-5 py-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{c.name}</p>
                <p className="truncate text-sm text-slate-500">
                  {c.website || c.address || "—"}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 sm:text-right">
                <span>{plural(c.departmentCount, "afdeling", "afdelingen")}</span>
                <span>
                  {plural(c.contactCount, "contactpersoon", "contactpersonen")}
                </span>
                <span>{plural(c.dealCount, "traject", "trajecten")}</span>
                <span>{formatEuro(c.defaultHourlyRate)}/u</span>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
