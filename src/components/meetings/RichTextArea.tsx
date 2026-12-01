"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  id: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
};

// Tekstveld met knoppen voor kopje en opsomming (zet "## " of "- " voor de regel(s)).
export function RichTextArea({ id, name, value, onChange, rows = 8, placeholder }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function prefixLines(prefix: string) {
    const el = ref.current;
    if (!el) return;
    const start = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let end = value.indexOf("\n", el.selectionEnd);
    if (end === -1) end = value.length;
    const block = value
      .slice(start, end)
      .split("\n")
      .map((l) => (l.startsWith(prefix) ? l.slice(prefix.length) : prefix + l.replace(/^(##\s+|[-*]\s+)/, "")))
      .join("\n");
    onChange(value.slice(0, start) + block + value.slice(end));
    requestAnimationFrame(() => el.focus());
  }

  return (
    <div>
      <div className="mb-1 flex gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => prefixLines("## ")}>
          Kopje
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => prefixLines("- ")}>
          • Opsomming
        </Button>
      </div>
      <textarea
        ref={ref}
        id={id}
        name={name}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400"
      />
    </div>
  );
}
