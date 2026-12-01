"use client";

import { useState, useTransition } from "react";
import { toggleActionItem } from "@/actions/meetings";

export function ActionItemCheck({ id, done, title }: { id: string; done: boolean; title: string }) {
  const [checked, setChecked] = useState(done);
  const [prev, setPrev] = useState(done);
  const [, startTransition] = useTransition();
  if (prev !== done) {
    setPrev(done);
    setChecked(done);
  }
  return (
    <input
      type="checkbox"
      checked={checked}
      aria-label={`${title} afronden`}
      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-700"
      onChange={(e) => {
        setChecked(e.target.checked);
        startTransition(() => {
          void toggleActionItem(id, e.target.checked);
        });
      }}
    />
  );
}
