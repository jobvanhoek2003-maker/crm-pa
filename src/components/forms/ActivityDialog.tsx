"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { ACTIVITY_KINDS, ACTIVITY_KIND_LABEL } from "@/lib/labels";
import { toDateStr } from "@/lib/dates";
import type { FormCompany } from "@/lib/options";
import type { FormState } from "@/lib/validators";

export type ActivityDefaults = {
  date?: string | null;
  kind?: string;
  text?: string;
  companyId?: string | null;
  departmentId?: string | null;
  contactId?: string | null;
  dealId?: string | null;
};

type Props = {
  companies: FormCompany[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: ActivityDefaults;
};

export function ActivityDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant={props.trigger.variant ?? "secondary"} onClick={() => setOpen(true)}>
        {props.trigger.label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={props.title}>
        <ActivityForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function ActivityForm({ companies, action, defaults, onDone }: Props & { onDone: () => void }) {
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
        <Field label="Datum" htmlFor="a-date" error={e.date}>
          <Input id="a-date" name="date" type="date" defaultValue={defaults?.date ?? toDateStr(new Date())} />
        </Field>
        <Field label="Soort" htmlFor="a-kind">
          <Select id="a-kind" name="kind" defaultValue={defaults?.kind ?? "CALL"}>
            {ACTIVITY_KINDS.map((k) => (
              <option key={k} value={k}>{ACTIVITY_KIND_LABEL[k]}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Klant" htmlFor="a-company" required error={e.companyId}>
        <Select id="a-company" name="companyId" value={companyId} onChange={(ev) => setCompanyId(ev.target.value)}>
          <option value="">— Kies een klant —</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Afdeling" htmlFor="a-dep">
          <Select key={`a-${companyId}`} id="a-dep" name="departmentId" defaultValue={keep ? (defaults?.departmentId ?? "") : ""} disabled={!company}>
            <option value="">— Geen —</option>
            {company?.departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Contactpersoon" htmlFor="a-contact">
          <Select key={`c-${companyId}`} id="a-contact" name="contactId" defaultValue={keep ? (defaults?.contactId ?? "") : ""} disabled={!company}>
            <option value="">— Geen —</option>
            {company?.contacts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Traject" htmlFor="a-deal">
          <Select key={`d-${companyId}`} id="a-deal" name="dealId" defaultValue={keep ? (defaults?.dealId ?? "") : ""} disabled={!company}>
            <option value="">— Geen —</option>
            {company?.deals.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Notitie" htmlFor="a-text" required error={e.text}>
        <Textarea id="a-text" name="text" rows={5} defaultValue={defaults?.text ?? ""} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onDone}>Annuleren</Button>
        <Button type="submit" disabled={pending}>{pending ? "Opslaan…" : "Opslaan"}</Button>
      </div>
    </form>
  );
}
