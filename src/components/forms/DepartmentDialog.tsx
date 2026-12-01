"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import type { FormState } from "@/lib/validators";

type Props = {
  companyId: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  trigger: { label: string; variant?: "primary" | "secondary" | "ghost" };
  title: string;
  defaults?: { name?: string; description?: string | null };
};

export function DepartmentDialog({ companyId, action, trigger, title, defaults }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={trigger.variant ?? "secondary"}
        onClick={() => setOpen(true)}
      >
        {trigger.label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <DepartmentForm
          companyId={companyId}
          action={action}
          defaults={defaults}
          onDone={() => setOpen(false)}
        />
      </Modal>
    </>
  );
}

function DepartmentForm({
  companyId,
  action,
  defaults,
  onDone,
}: {
  companyId: string;
  action: Props["action"];
  defaults?: Props["defaults"];
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.message === "ok") onDone();
  }, [state.message, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Naam" htmlFor="dep-name" required error={e.name}>
        <Input id="dep-name" name="name" defaultValue={defaults?.name ?? ""} autoFocus />
      </Field>
      <Field label="Omschrijving" htmlFor="dep-description" error={e.description}>
        <Textarea
          id="dep-description"
          name="description"
          defaultValue={defaults?.description ?? ""}
        />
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
