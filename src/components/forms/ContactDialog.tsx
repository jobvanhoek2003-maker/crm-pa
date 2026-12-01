"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import type { FormState } from "@/lib/validators";

type Props = {
  companyId: string;
  departments: { id: string; name: string }[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: {
    name?: string;
    departmentId?: string | null;
    role?: string | null;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
  };
};

export function ContactDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={props.trigger.variant ?? "secondary"}
        onClick={() => setOpen(true)}
      >
        {props.trigger.label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={props.title}>
        <ContactForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function ContactForm({
  companyId,
  departments,
  action,
  defaults,
  onDone,
}: Props & { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.message === "ok") onDone();
  }, [state.message, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Naam" htmlFor="c-name" required error={e.name}>
        <Input id="c-name" name="name" defaultValue={defaults?.name ?? ""} autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Functie" htmlFor="c-role" error={e.role}>
          <Input id="c-role" name="role" defaultValue={defaults?.role ?? ""} />
        </Field>
        <Field label="Afdeling" htmlFor="c-dep" error={e.departmentId}>
          <Select
            id="c-dep"
            name="departmentId"
            defaultValue={defaults?.departmentId ?? ""}
          >
            <option value="">— Geen afdeling —</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="E-mail" htmlFor="c-email" error={e.email}>
          <Input
            id="c-email"
            name="email"
            type="email"
            defaultValue={defaults?.email ?? ""}
          />
        </Field>
        <Field label="Telefoon" htmlFor="c-phone" error={e.phone}>
          <Input id="c-phone" name="phone" type="tel" defaultValue={defaults?.phone ?? ""} />
        </Field>
      </div>
      <Field label="Notities" htmlFor="c-notes" error={e.notes}>
        <Textarea id="c-notes" name="notes" defaultValue={defaults?.notes ?? ""} />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Annuleren
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan…" : "Opslaan"}
        </Button>
      </div>
    </form>
  );
}
