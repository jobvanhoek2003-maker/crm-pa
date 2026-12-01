"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { toDateStr } from "@/lib/dates";
import type { FormCompany } from "@/lib/options";
import type { FormState } from "@/lib/validators";

export type TimeEntryDefaults = {
  date?: string | null;
  hours?: number;
  description?: string | null;
  companyId?: string | null;
  dealId?: string | null;
};

type Props = {
  companies: FormCompany[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: TimeEntryDefaults;
};

export function TimeEntryDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant={props.trigger.variant ?? "secondary"} onClick={() => setOpen(true)}>
        {props.trigger.label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={props.title}>
        <TimeEntryForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function TimeEntryForm({ companies, action, defaults, onDone }: Props & { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const [companyId, setCompanyId] = useState(defaults?.companyId ?? "");
  const e = state.errors ?? {};
  const company = companies.find((c) => c.id === companyId);
  const keep = companyId === (defaults?.companyId ?? "");

  useEffect(() => {
    if (state.message === "ok") onDone();
  }, [state.message, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Datum" htmlFor="u-date" required error={e.date}>
          <Input id="u-date" name="date" type="date" defaultValue={defaults?.date ?? toDateStr(new Date())} />
        </Field>
        <Field label="Aantal uren" htmlFor="u-hours" required hint="Bijv. 1,5" error={e.hours}>
          <Input
            id="u-hours"
            name="hours"
            inputMode="decimal"
            placeholder="1,5"
            defaultValue={defaults?.hours != null ? String(defaults.hours).replace(".", ",") : ""}
            autoFocus
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Klant" htmlFor="u-company" required error={e.companyId}>
          <Select id="u-company" name="companyId" value={companyId} onChange={(ev) => setCompanyId(ev.target.value)}>
            <option value="">— Kies een klant —</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Traject" htmlFor="u-deal" error={e.dealId}>
          <Select key={companyId} id="u-deal" name="dealId" defaultValue={keep ? (defaults?.dealId ?? "") : ""} disabled={!company}>
            <option value="">— Geen traject —</option>
            {company?.deals.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Omschrijving" htmlFor="u-desc" error={e.description}>
        <Textarea id="u-desc" name="description" defaultValue={defaults?.description ?? ""} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onDone}>Annuleren</Button>
        <Button type="submit" disabled={pending}>{pending ? "Opslaan…" : "Opslaan"}</Button>
      </div>
    </form>
  );
}
