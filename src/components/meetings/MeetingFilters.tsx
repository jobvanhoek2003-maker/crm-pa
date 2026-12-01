"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select } from "@/components/ui/Input";

type Filters = { q: string; company: string; deal: string; form: string; month: string };

export function MeetingFilters({
  current,
  companies,
  deals,
  months,
}: {
  current: Filters;
  companies: { id: string; name: string }[];
  deals: { id: string; title: string; companyId: string }[];
  months: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [q, setQ] = useState(current.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function go(patch: Partial<Filters>) {
    const next = { ...current, q, ...patch };
    // Een ander traject dan de gekozen klant heeft geen zin: traject loslaten bij klantwissel.
    if (patch.company !== undefined && patch.deal === undefined) next.deal = "";
    const p = new URLSearchParams();
    if (next.q.trim()) p.set("q", next.q.trim());
    if (next.company) p.set("company", next.company);
    if (next.deal) p.set("deal", next.deal);
    if (next.form) p.set("form", next.form);
    if (next.month && next.month !== "all") p.set("month", next.month);
    const qs = p.toString();
    router.push(qs ? `/meetings?${qs}` : "/meetings");
  }

  const dealOptions = current.company ? deals.filter((d) => d.companyId === current.company) : deals;

  return (
    <div className="space-y-3">
      <Input
        type="search"
        placeholder="Zoek in onderwerp, agenda, verslag en besluiten…"
        aria-label="Zoek meetings"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          const value = e.target.value;
          timer.current = setTimeout(() => go({ q: value }), 350);
        }}
      />
      <div className="flex flex-wrap gap-3">
        <Select aria-label="Klant" className="w-auto min-w-40" value={current.company} onChange={(e) => go({ company: e.target.value })}>
          <option value="">Alle klanten</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select aria-label="Traject" className="w-auto min-w-40" value={current.deal} onChange={(e) => go({ deal: e.target.value })}>
          <option value="">Alle trajecten</option>
          {dealOptions.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </Select>
        <Select aria-label="Vorm" className="w-auto min-w-40" value={current.form} onChange={(e) => go({ form: e.target.value })}>
          <option value="">Alle vormen</option>
          <option value="ONLINE">Online</option>
          <option value="PHYSICAL">Fysiek (alle)</option>
          <option value="ONSITE_CLIENT">Fysiek bij de klant</option>
          <option value="ONSITE_OWN">Fysiek op eigen kantoor</option>
          <option value="PHONE">Telefonisch</option>
        </Select>
        <Select aria-label="Periode" className="w-auto min-w-40" value={current.month} onChange={(e) => go({ month: e.target.value })}>
          <option value="all">Alle maanden</option>
          {months.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </Select>
      </div>
    </div>
  );
}
