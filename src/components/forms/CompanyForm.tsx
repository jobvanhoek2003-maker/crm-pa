"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import type { FormState } from "@/lib/validators";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  cancelHref: string;
  submitLabel: string;
  defaults?: {
    name?: string;
    website?: string | null;
    address?: string | null;
    defaultHourlyRate?: number;
    notes?: string | null;
  };
};

export function CompanyForm({ action, cancelHref, submitLabel, defaults }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {}
  );
  const e = state.errors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Naam" htmlFor="name" required error={e.name}>
        <Input id="name" name="name" defaultValue={defaults?.name ?? ""} autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Website" htmlFor="website" error={e.website}>
          <Input
            id="website"
            name="website"
            placeholder="https://voorbeeld.nl"
            defaultValue={defaults?.website ?? ""}
          />
        </Field>
        <Field
          label="Standaard uurtarief (€)"
          htmlFor="defaultHourlyRate"
          hint="Wordt gebruikt voor uren zonder eigen traject-tarief."
          error={e.defaultHourlyRate}
        >
          <Input
            id="defaultHourlyRate"
            name="defaultHourlyRate"
            inputMode="decimal"
            placeholder="85,00"
            defaultValue={
              defaults?.defaultHourlyRate != null
                ? String(defaults.defaultHourlyRate).replace(".", ",")
                : ""
            }
          />
        </Field>
      </div>
      <Field label="Adres" htmlFor="address" error={e.address}>
        <Textarea
          id="address"
          name="address"
          rows={2}
          defaultValue={defaults?.address ?? ""}
        />
      </Field>
      <Field label="Algemene notities" htmlFor="notes" error={e.notes}>
        <Textarea id="notes" name="notes" rows={4} defaultValue={defaults?.notes ?? ""} />
      </Field>
      <div className="flex items-center justify-end gap-2 pt-2">
        <Link
          href={cancelHref}
          className="inline-flex h-10 items-center rounded-md px-4 text-sm text-slate-700 hover:bg-slate-100"
        >
          Annuleren
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
