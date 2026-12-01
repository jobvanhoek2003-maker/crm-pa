"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

// Kopieert de samenvatting naar het klembord, met een vangnet voor browsers die dat blokkeren.
export function CopySummaryButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "manual">("idle");
  const area = useRef<HTMLTextAreaElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("manual");
      requestAnimationFrame(() => area.current?.select());
    }
  }

  return (
    <div>
      <Button type="button" variant="secondary" size="sm" onClick={copy}>
        {state === "ok" ? "Gekopieerd ✓" : "Kopieer als samenvatting"}
      </Button>
      {state === "manual" ? (
        <div className="mt-3 space-y-1">
          <p className="text-xs text-slate-500">Kopiëren lukte niet automatisch. Selecteer de tekst hieronder en kopieer hem zelf.</p>
          <textarea ref={area} readOnly value={text} rows={10} className="w-full rounded-md border border-slate-200 bg-white p-2 text-sm" />
        </div>
      ) : null}
    </div>
  );
}
