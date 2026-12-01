"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/Input";

export function UrenFilters({
  month,
  company,
  months,
  companies,
}: {
  month: string;
  company: string;
  months: { value: string; label: string }[];
  companies: { id: string; name: string }[];
}) {
  const router = useRouter();
  function go(next: { month?: string; company?: string }) {
    const p = new URLSearchParams();
    const m = next.month ?? month;
    const c = next.company ?? company;
    p.set("month", m);
    if (c) p.set("company", c);
    router.push(`/uren?${p.toString()}`);
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Select aria-label="Maand" className="w-auto min-w-44" value={month} onChange={(e) => go({ month: e.target.value })}>
        <option value="all">Alle maanden</option>
        {months.map((m) => (
          <option key={m.value} value={m.value}>{m.label}</option>
        ))}
      </Select>
      <Select aria-label="Klant" className="w-auto min-w-44" value={company} onChange={(e) => go({ company: e.target.value })}>
        <option value="">Alle klanten</option>
        {companies.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </Select>
    </div>
  );
}
