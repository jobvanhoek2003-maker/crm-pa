"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { DEAL_STAGE_LABEL, DEAL_STAGE_ORDER, type DealStage } from "@/lib/labels";
import type { FormState } from "@/lib/validators";

export type CompanyOption = {
  id: string;
  name: string;
  departments: { id: string; name: string }[];
};

export type DealDefaults = {
  companyId?: string;
  departmentId?: string | null;
  title?: string;
  stage?: string;
  value?: number | null;
  hourlyRate?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
};

type Props = {
  companies: CompanyOption[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: DealDefaults;
};

const num = (n?: number | null) => (n == null ? "" : String(n).replace(".", ","));

export function DealDialog(props: Props) {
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
        <DealForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function DealForm({
  companies,
  action,
  defaults,
  onDone,
}: Props & { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const [companyId, setCompanyId] = useState(
    defaults?.companyId ?? (companies.length === 1 ? companies[0].id : "")
  );
  const e = state.errors ?? {};
  const departments = companies.find((c) => c.id === companyId)?.departments ?? [];

  useEffect(() => {
    if (state.message === "ok") onDone();
  }, [state.message, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Titel" htmlFor="d-title" required error={e.title}>
        <Input id="d-title" name="title" defaultValue={defaults?.title ?? ""} autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Klant" htmlFor="d-company" required error={e.companyId}>
          <Select
            id="d-company"
            name="companyId"
            value={companyId}
            onChange={(ev) => setCompanyId(ev.target.value)}
          >
            <option value="">— Kies een klant —</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Afdeling" htmlFor="d-dep" error={e.departmentId}>
          <Select
            // key zorgt dat de keuze reset als de klant wisselt
            key={companyId}
            id="d-dep"
            name="departmentId"
            defaultValue={
              companyId === defaults?.companyId ? (defaults?.departmentId ?? "") : ""
            }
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
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fase" htmlFor="d-stage">
          <Select id="d-stage" name="stage" defaultValue={defaults?.stage ?? "LEAD"}>
            {DEAL_STAGE_ORDER.map((s: DealStage) => (
              <option key={s} value={s}>
                {DEAL_STAGE_LABEL[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Waarde (€)" htmlFor="d-value" error={e.value}>
          <Input
            id="d-value"
            name="value"
            inputMode="decimal"
            placeholder="5.000,00"
            defaultValue={num(defaults?.value)}
          />
        </Field>
        <Field
          label="Uurtarief (€)"
          htmlFor="d-rate"
          hint="Leeg = tarief van de klant"
          error={e.hourlyRate}
        >
          <Input
            id="d-rate"
            name="hourlyRate"
            inputMode="decimal"
            defaultValue={num(defaults?.hourlyRate)}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Startdatum" htmlFor="d-start" error={e.startDate}>
          <Input id="d-start" name="startDate" type="date" defaultValue={defaults?.startDate ?? ""} />
        </Field>
        <Field label="Einddatum" htmlFor="d-end" error={e.endDate}>
          <Input id="d-end" name="endDate" type="date" defaultValue={defaults?.endDate ?? ""} />
        </Field>
      </div>
      <Field label="Omschrijving" htmlFor="d-desc" error={e.description}>
        <Textarea id="d-desc" name="description" defaultValue={defaults?.description ?? ""} />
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
