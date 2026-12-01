"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import type { SearchGroup } from "@/lib/search";
import { cn } from "@/lib/utils";

const DEBOUNCE_MS = 250;

export function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ q: string; groups: SearchGroup[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  // Cmd+K / Ctrl+K opent het zoekvenster.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Zoekt terwijl je typt, met een kleine vertraging.
  const q = query.trim();
  useEffect(() => {
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!res.ok) throw new Error("zoeken mislukt");
        const data = (await res.json()) as { groups: SearchGroup[] };
        setResult({ q, groups: data.groups });
        setActive(0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setResult({ q, groups: [] });
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, open]);

  const groups = useMemo(() => (q.length >= 2 && result?.q === q ? result.groups : []), [q, result]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  function close() {
    setOpen(false);
    setQuery("");
    setResult(null);
    setActive(0);
  }

  function go(href: string) {
    close();
    router.push(href);
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && flat[active]) {
      e.preventDefault();
      go(flat[active].href);
    }
  }

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, groups]);

  let index = -1;
  const done = q.length >= 2 && result?.q === q && !loading;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-500 hover:bg-slate-50 sm:w-80"
        aria-label="Zoeken"
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
          <path d="M14 14l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="flex-1 text-left">Zoeken…</span>
        <kbd className="hidden rounded border border-slate-200 px-1.5 text-xs text-slate-400 sm:inline">⌘K</kbd>
      </button>

      <Modal open={open} onClose={close} title="Zoeken" className="max-w-xl">
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKey}
          placeholder="Zoek in klanten, contactpersonen, trajecten, notities…"
          aria-label="Zoekterm"
          className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
        <div ref={listRef} className="mt-3 max-h-[50vh] overflow-y-auto">
          {q.length < 2 ? (
            <p className="py-6 text-center text-sm text-slate-400">Typ minstens 2 letters.</p>
          ) : loading && groups.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Zoeken…</p>
          ) : done && groups.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Niets gevonden voor “{q}”.</p>
          ) : (
            groups.map((g) => (
              <section key={g.kind} className="mb-3">
                <h4 className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.label}</h4>
                <ul>
                  {g.items.map((item) => {
                    index += 1;
                    const isActive = index === active;
                    const i = index;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          data-active={isActive}
                          onMouseEnter={() => setActive(i)}
                          onClick={() => go(item.href)}
                          className={cn(
                            "w-full rounded-md px-2 py-2 text-left",
                            isActive ? "bg-slate-100" : "hover:bg-slate-50"
                          )}
                        >
                          <span className="block truncate text-sm font-medium text-slate-900">{item.title}</span>
                          {item.subtitle ? (
                            <span className="block truncate text-xs text-slate-500">{item.subtitle}</span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
        <p className="mt-2 hidden text-xs text-slate-400 sm:block">↑↓ om te kiezen · Enter om te openen · Esc om te sluiten</p>
      </Modal>
    </>
  );
}
