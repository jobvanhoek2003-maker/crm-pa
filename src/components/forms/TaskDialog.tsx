"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import type { FormCompany } from "@/lib/options";
import type { FormState } from "@/lib/validators";

export type TaskDefaults = {
  title?: string;
  deadline?: string | null;
  companyId?: string | null;
  contactId?: string | null;
  dealId?: string | null;
};

type Props = {
  companies: FormCompany[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: TaskDefaults;
};

export function TaskDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant={props.trigger.variant ?? "secondary"} onClick={() => setOpen(true)}>
        {props.trigger.label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={props.title}>
        <TaskForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function TaskForm({ companies, action, defaults, onDone }: Props & { onDone: () => void }) {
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
      <Field label="Titel" htmlFor="t-title" required error={e.title}>
        <Input id="t-title" name="title" defaultValue={defaults?.title ?? ""} autoFocus />
      </Field>
      <Field label="Deadline" htmlFor="t-deadline" error={e.deadline}>
        <Input id="t-deadline" name="deadline" type="date" defaultValue={defaults?.deadline ?? ""} />
      </Field>
      <Field label="Klant" htmlFor="t-company" error={e.companyId}>
        <Select id="t-company" name="companyId" value={companyId} onChange={(ev) => setCompanyId(ev.target.value)}>
          <option value="">— Geen klant —</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contactpersoon" htmlFor="t-contact" error={e.contactId}>
          <Select key={`c-${companyId}`} id="t-contact" name="contactId" defaultValue={keep ? (defaults?.contactId ?? "") : ""} disabled={!company}>
            <option value="">— Geen —</option>
            {company?.contacts.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Traject" htmlFor="t-deal" error={e.dealId}>
          <Select key={`d-${companyId}`} id="t-deal" name="dealId" defaultValue={keep ? (defaults?.dealId ?? "") : ""} disabled={!company}>
            <option value="">— Geen —</option>
            {company?.deals.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onDone}>Annuleren</Button>
        <Button type="submit" disabled={pending}>{pending ? "Opslaan…" : "Opslaan"}</Button>
      </div>
    </form>
  );
}
