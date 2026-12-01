"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

type ConfirmFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
  message: string;
  confirmLabel?: string;
  variant?: "primary" | "danger" | "secondary" | "ghost";
  className?: string;
  hidden?: Record<string, string>;
};

// Wrapt een server action in een form met een bevestigingsdialoog
// (native window.confirm — simpel en toegankelijk). Voorkomt
// per ongeluk verwijderen.
export function ConfirmForm({
  action,
  children,
  message,
  className,
  hidden,
  variant = "danger",
}: ConfirmFormProps) {
  return (
    <form
      action={action}
      className={cn("inline", className)}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {hidden
        ? Object.entries(hidden).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))
        : null}
      <Button type="submit" variant={variant} size="sm">
        {children}
      </Button>
    </form>
  );
}
