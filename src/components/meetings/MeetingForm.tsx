"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Label";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { RichTextArea } from "./RichTextArea";
import {
  ASSIGNEES,
  ASSIGNEE_LABEL,
  MEETING_FORMS,
  MEETING_FORM_LABEL,
  MEETING_PLATFORMS,
  MEETING_PLATFORM_LABEL,
} from "@/lib/labels";
import { toDateStr } from "@/lib/dates";
import { durationMinutes, formatDuration } from "@/lib/meetings";
import type { FormCompany } from "@/lib/options";
import { saveMeetingDraft } from "@/actions/meetings";
import type { FormState } from "@/lib/validators";

const BACKUP_KEY = "crm-meeting-draft-new";
const AUTOSAVE_MS = 2500;

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
function readBackup(): string | null {
  try {
    return localStorage.getItem(BACKUP_KEY);
  } catch {
    return null;
  }
}

export type ActionItemDefault = {
  id?: string;
  description: string;
  assignee: string;
  contactId: string;
  deadline: string;
};

export type MeetingDefaults = {
  title?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  form?: string;
  platform?: string | null;
  meetingUrl?: string | null;
  location?: string | null;
  companyId?: string;
  departmentId?: string | null;
  dealId?: string | null;
  attendeeIds?: string[];
  externalAttendees?: string | null;
  agenda?: string | null;
  notes?: string | null;
  decisions?: string | null;
  nextMeetingDate?: string | null;
  actionItems?: ActionItemDefault[];
};

type Props = {
  companies: FormCompany[];
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  cancelHref: string;
  submitLabel: string;
  defaults?: MeetingDefaults;
  // Alleen voor nieuwe verslagen en bestaande concepten; draftId is het al opgeslagen concept.
  autosave?: boolean;
  draftId?: string;
};

export function MeetingForm({ companies, action, cancelHref, submitLabel, defaults, autosave = false, draftId: initialDraftId }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const e = state.errors ?? {};

  // Alles is "controlled": zo blijft het ingevulde staan als er een validatiefout is.
  const [title, setTitle] = useState(defaults?.title ?? "");
  const [date, setDate] = useState(defaults?.date ?? toDateStr(new Date()));
  const [startTime, setStartTime] = useState(defaults?.startTime ?? "09:00");
  const [endTime, setEndTime] = useState(defaults?.endTime ?? "10:00");
  const [form, setForm] = useState(defaults?.form ?? "ONLINE");
  const [platform, setPlatform] = useState(defaults?.platform ?? "TEAMS");
  const [meetingUrl, setMeetingUrl] = useState(defaults?.meetingUrl ?? "");
  const [location, setLocation] = useState(defaults?.location ?? "");
  const [companyId, setCompanyId] = useState(defaults?.companyId ?? "");
  const [departmentId, setDepartmentId] = useState(defaults?.departmentId ?? "");
  const [dealId, setDealId] = useState(defaults?.dealId ?? "");
  const [attendeeIds, setAttendeeIds] = useState<string[]>(defaults?.attendeeIds ?? []);
  const [externalAttendees, setExternalAttendees] = useState(defaults?.externalAttendees ?? "");
  const [agenda, setAgenda] = useState(defaults?.agenda ?? "");
  const [notes, setNotes] = useState(defaults?.notes ?? "");
  const [decisions, setDecisions] = useState(defaults?.decisions ?? "");
  const [nextMeetingDate, setNextMeetingDate] = useState(defaults?.nextMeetingDate ?? "");
  const [items, setItems] = useState<ActionItemDefault[]>(defaults?.actionItems ?? []);

  const values = { title, date, startTime, endTime, form, platform, meetingUrl, location, companyId, departmentId, dealId, attendeeIds, externalAttendees, agenda, notes, decisions, nextMeetingDate, items };
  const snapshot = JSON.stringify(values);
  const [initialSnapshot] = useState(snapshot);
  const [draftId, setDraftId] = useState(initialDraftId ?? "");
  const [status, setStatus] = useState("");
  const [bannerGone, setBannerGone] = useState(false);
  const saving = useRef(false);
  const draftRef = useRef(initialDraftId ?? "");
  const backup = useSyncExternalStore(subscribeStorage, readBackup, () => null);

  // Slaat na een korte pauze automatisch een concept op (zodra er een klant gekozen is);
  // tot dan staat een kopie in de browser als vangnet.
  useEffect(() => {
    if (!autosave || snapshot === initialSnapshot) return;
    if (!draftRef.current) {
      try {
        localStorage.setItem(BACKUP_KEY, snapshot);
      } catch {}
    }
    if (!companyId) return;

    const v = JSON.parse(snapshot) as typeof values;
    const run = async () => {
      if (saving.current) {
        timer = setTimeout(run, 1000);
        return;
      }
      saving.current = true;
      setStatus("Concept opslaan…");
      try {
        const fd = new FormData();
        for (const k of ["title", "date", "startTime", "endTime", "form", "platform", "meetingUrl", "location", "companyId", "departmentId", "dealId", "externalAttendees", "agenda", "notes", "decisions", "nextMeetingDate"] as const) {
          fd.append(k, String(v[k] ?? ""));
        }
        v.attendeeIds.forEach((id) => fd.append("attendeeIds", id));
        fd.append("actionItems", JSON.stringify(v.items));
        const res = await saveMeetingDraft(draftRef.current || null, fd);
        if (res.id) {
          draftRef.current = res.id;
          setDraftId(res.id);
          try {
            localStorage.removeItem(BACKUP_KEY);
          } catch {}
          setStatus(`Concept opgeslagen om ${new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}`);
        } else {
          setStatus(res.error ?? "Concept opslaan mislukt");
        }
      } catch {
        setStatus("Concept opslaan mislukt (geen verbinding?)");
      } finally {
        saving.current = false;
      }
    };
    let timer: ReturnType<typeof setTimeout> = setTimeout(run, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [snapshot, initialSnapshot, autosave, companyId]);

  function restoreBackup() {
    try {
      const b = JSON.parse(backup ?? "{}") as Partial<typeof values>;
      if (b.title !== undefined) setTitle(b.title);
      if (b.date) setDate(b.date);
      if (b.startTime) setStartTime(b.startTime);
      if (b.endTime) setEndTime(b.endTime);
      if (b.form) setForm(b.form);
      if (b.platform) setPlatform(b.platform);
      setMeetingUrl(b.meetingUrl ?? "");
      setLocation(b.location ?? "");
      setCompanyId(b.companyId ?? "");
      setDepartmentId(b.departmentId ?? "");
      setDealId(b.dealId ?? "");
      setAttendeeIds(b.attendeeIds ?? []);
      setExternalAttendees(b.externalAttendees ?? "");
      setAgenda(b.agenda ?? "");
      setNotes(b.notes ?? "");
      setDecisions(b.decisions ?? "");
      setNextMeetingDate(b.nextMeetingDate ?? "");
      setItems(b.items ?? []);
    } catch {}
    setBannerGone(true);
  }

  function discardBackup() {
    try {
      localStorage.removeItem(BACKUP_KEY);
    } catch {}
    setBannerGone(true);
  }

  const company = companies.find((c) => c.id === companyId);
  const duration = durationMinutes(startTime, endTime);

  function changeCompany(id: string) {
    const prevAddress = company?.address ?? "";
    const next = companies.find((c) => c.id === id);
    setCompanyId(id);
    setDepartmentId("");
    setDealId("");
    setAttendeeIds([]);
    setItems((list) => list.map((i) => ({ ...i, contactId: "" })));
    // Adres van de klant alleen overnemen als het veld leeg is of nog het vorige klantadres bevat.
    if (form === "ONSITE_CLIENT" && (location.trim() === "" || location === prevAddress)) setLocation(next?.address ?? "");
  }

  function changeForm(next: string) {
    setForm(next);
    if (next === "ONSITE_CLIENT" && location.trim() === "") setLocation(company?.address ?? "");
  }

  function toggleAttendee(id: string) {
    setAttendeeIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  function updateItem(i: number, patch: Partial<ActionItemDefault>) {
    setItems((list) => list.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }

  const isOnsite = form === "ONSITE_CLIENT" || form === "ONSITE_OWN";

  return (
    <form
      action={formAction}
      onSubmit={() => {
        try {
          localStorage.removeItem(BACKUP_KEY);
        } catch {}
      }}
      className="space-y-6"
    >
      <input type="hidden" name="draftId" value={draftId} />
      {autosave && backup && !bannerGone && snapshot === initialSnapshot ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <span>Er staat een niet-opgeslagen concept van een eerder, onderbroken verslag klaar.</span>
          <span className="flex gap-2">
            <Button type="button" size="sm" onClick={restoreBackup}>Herstellen</Button>
            <Button type="button" size="sm" variant="secondary" onClick={discardBackup}>Weggooien</Button>
          </span>
        </div>
      ) : null}
      {state.message ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{state.message}</p> : null}

      <Card>
        <CardHeader><CardTitle>Algemeen</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          <Field label="Onderwerp" htmlFor="m-title" required error={e.title}>
            <Input id="m-title" name="title" value={title} onChange={(ev) => setTitle(ev.target.value)} placeholder="Bijv. Kick-off procesanalyse inkoop" autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Datum" htmlFor="m-date" required error={e.date}>
              <Input id="m-date" name="date" type="date" value={date} onChange={(ev) => setDate(ev.target.value)} />
            </Field>
            <Field label="Begintijd" htmlFor="m-start" required error={e.startTime}>
              <Input id="m-start" name="startTime" type="time" value={startTime} onChange={(ev) => setStartTime(ev.target.value)} />
            </Field>
            <Field label="Eindtijd" htmlFor="m-end" required error={e.endTime} hint={`Duur: ${formatDuration(duration)}`}>
              <Input id="m-end" name="endTime" type="time" value={endTime} onChange={(ev) => setEndTime(ev.target.value)} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Klant" htmlFor="m-company" required error={e.companyId}>
              <Select id="m-company" name="companyId" value={companyId} onChange={(ev) => changeCompany(ev.target.value)}>
                <option value="">— Kies een klant —</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Afdeling" htmlFor="m-dep" error={e.departmentId}>
              <Select id="m-dep" name="departmentId" value={departmentId} onChange={(ev) => setDepartmentId(ev.target.value)} disabled={!company}>
                <option value="">— Geen —</option>
                {company?.departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Traject" htmlFor="m-deal" error={e.dealId}>
              <Select id="m-deal" name="dealId" value={dealId} onChange={(ev) => setDealId(ev.target.value)} disabled={!company}>
                <option value="">— Geen —</option>
                {company?.deals.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Vorm" htmlFor="m-form" required>
            <Select id="m-form" name="form" value={form} onChange={(ev) => changeForm(ev.target.value)}>
              {MEETING_FORMS.map((f) => (
                <option key={f} value={f}>{MEETING_FORM_LABEL[f]}</option>
              ))}
            </Select>
          </Field>

          {form === "ONLINE" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Platform" htmlFor="m-platform" error={e.platform}>
                <Select id="m-platform" name="platform" value={platform} onChange={(ev) => setPlatform(ev.target.value)}>
                  {MEETING_PLATFORMS.map((p) => (
                    <option key={p} value={p}>{MEETING_PLATFORM_LABEL[p]}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Link van de meeting" htmlFor="m-url" error={e.meetingUrl}>
                <Input id="m-url" name="meetingUrl" type="url" inputMode="url" value={meetingUrl} onChange={(ev) => setMeetingUrl(ev.target.value)} placeholder="https://…" />
              </Field>
            </div>
          ) : null}
          {isOnsite ? (
            <Field label="Locatie / adres" htmlFor="m-location" error={e.location}>
              <Textarea id="m-location" name="location" rows={2} value={location} onChange={(ev) => setLocation(ev.target.value)} />
            </Field>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Aanwezigen</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          {!company ? (
            <p className="text-sm text-slate-500">Kies eerst een klant om contactpersonen te selecteren.</p>
          ) : company.contacts.length === 0 ? (
            <p className="text-sm text-slate-500">Deze klant heeft nog geen contactpersonen.</p>
          ) : (
            <div className="grid gap-1 sm:grid-cols-2">
              {company.contacts.map((c) => (
                <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    name="attendeeIds"
                    value={c.id}
                    checked={attendeeIds.includes(c.id)}
                    onChange={() => toggleAttendee(c.id)}
                    className="h-5 w-5 rounded border-slate-300 accent-teal-700"
                  />
                  <span className="text-sm">{c.name}</span>
                </label>
              ))}
            </div>
          )}
          {e.attendeeIds ? <p className="text-xs text-red-600">{e.attendeeIds}</p> : null}
          <Field label="Overige aanwezigen" htmlFor="m-ext" hint="Vrije tekst, bijv. namen van mensen die niet als contactpersoon zijn opgeslagen.">
            <Input id="m-ext" name="externalAttendees" value={externalAttendees} onChange={(ev) => setExternalAttendees(ev.target.value)} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Verslag</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          <Field label="Agenda / onderwerpen" htmlFor="m-agenda">
            <Textarea id="m-agenda" name="agenda" rows={3} value={agenda} onChange={(ev) => setAgenda(ev.target.value)} />
          </Field>
          <Field label="Wat is er besproken" htmlFor="m-notes" hint="Gebruik de knoppen voor een kopje of opsomming.">
            <RichTextArea id="m-notes" name="notes" value={notes} onChange={setNotes} rows={10} />
          </Field>
          <Field label="Besluiten / afspraken" htmlFor="m-decisions">
            <Textarea id="m-decisions" name="decisions" rows={4} value={decisions} onChange={(ev) => setDecisions(ev.target.value)} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Actiepunten</CardTitle>
          <Button type="button" size="sm" variant="secondary" onClick={() => setItems((l) => [...l, { description: "", assignee: "ME", contactId: "", deadline: "" }])}>
            + Actiepunt
          </Button>
        </CardHeader>
        <CardBody className="space-y-4">
          <input type="hidden" name="actionItems" value={JSON.stringify(items)} />
          {items.length === 0 ? <p className="text-sm text-slate-500">Nog geen actiepunten.</p> : null}
          {items.map((it, i) => (
            <div key={it.id ?? `new-${i}`} className="space-y-3 rounded-md border border-slate-200 p-3">
              <Field label="Omschrijving" htmlFor={`ai-d-${i}`} error={e[`actionItems.${i}.description`]}>
                <Input id={`ai-d-${i}`} value={it.description} onChange={(ev) => updateItem(i, { description: ev.target.value })} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Wie pakt het op" htmlFor={`ai-a-${i}`}>
                  <Select id={`ai-a-${i}`} value={it.assignee} onChange={(ev) => updateItem(i, { assignee: ev.target.value, contactId: "" })}>
                    {ASSIGNEES.map((a) => (
                      <option key={a} value={a}>{ASSIGNEE_LABEL[a]}</option>
                    ))}
                  </Select>
                </Field>
                {it.assignee === "CONTACT" ? (
                  <Field label="Contactpersoon" htmlFor={`ai-c-${i}`} error={e[`actionItems.${i}.contactId`]}>
                    <Select id={`ai-c-${i}`} value={it.contactId} onChange={(ev) => updateItem(i, { contactId: ev.target.value })}>
                      <option value="">— Kies —</option>
                      {company?.contacts.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                  </Field>
                ) : null}
                <Field label="Deadline" htmlFor={`ai-dl-${i}`}>
                  <Input id={`ai-dl-${i}`} type="date" value={it.deadline} onChange={(ev) => updateItem(i, { deadline: ev.target.value })} />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button type="button" size="sm" variant="ghost" onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))}>
                  Verwijderen
                </Button>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Volgende afspraak</CardTitle></CardHeader>
        <CardBody>
          <Field label="Datum (optioneel)" htmlFor="m-next" error={e.nextMeetingDate}>
            <Input id="m-next" name="nextMeetingDate" type="date" value={nextMeetingDate} onChange={(ev) => setNextMeetingDate(ev.target.value)} className="sm:max-w-xs" />
          </Field>
        </CardBody>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-[color:var(--background)]/95 px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pb-6">
        {autosave ? <span className="mr-auto text-xs text-slate-500" aria-live="polite">{status || "Wordt automatisch als concept bewaard."}</span> : null}
        <Link href={cancelHref} className="inline-flex h-10 items-center rounded-md px-4 text-sm text-slate-700 hover:bg-slate-100">
          Annuleren
        </Link>
        <Button type="submit" disabled={pending}>{pending ? "Opslaan…" : submitLabel}</Button>
      </div>
    </form>
  );
}
