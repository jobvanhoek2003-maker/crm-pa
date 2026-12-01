"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { resolveRate } from "@/lib/time";
import { MEETING_FORMS, MEETING_PLATFORMS, ASSIGNEES } from "@/lib/labels";
import { toMinutes } from "@/lib/meetings";
import { persistMeeting } from "@/lib/meetingPersist";
import { meetingSchema, timeEntrySchema, type FormState, zodErrorsToFormErrors } from "@/lib/validators";

type Parsed = ReturnType<typeof meetingSchema.parse>;

function readForm(formData: FormData) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  obj.attendeeIds = formData.getAll("attendeeIds").map(String);
  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("actionItems") ?? "[]"));
  } catch {
    items = [];
  }
  // lege rijen negeren
  obj.actionItems = Array.isArray(items)
    ? items.filter((i) => typeof i?.description === "string" && i.description.trim() !== "")
    : [];
  return obj;
}

// Afdeling, traject en contactpersonen moeten bij de gekozen klant horen.
async function checkRelations(d: Parsed): Promise<Record<string, string> | null> {
  const contactIds = [...new Set([...d.attendeeIds, ...d.actionItems.map((a) => a.contactId).filter((x): x is string => !!x)])];
  const [company, department, deal, contacts] = await Promise.all([
    prisma.company.findUnique({ where: { id: d.companyId }, select: { id: true } }),
    d.departmentId ? prisma.department.findFirst({ where: { id: d.departmentId, companyId: d.companyId }, select: { id: true } }) : null,
    d.dealId ? prisma.deal.findFirst({ where: { id: d.dealId, companyId: d.companyId }, select: { id: true } }) : null,
    contactIds.length ? prisma.contact.count({ where: { id: { in: contactIds }, companyId: d.companyId } }) : 0,
  ]);
  if (!company) return { companyId: "Klant niet gevonden" };
  if (d.departmentId && !department) return { departmentId: "Deze afdeling hoort niet bij de klant" };
  if (d.dealId && !deal) return { dealId: "Dit traject hoort niet bij de klant" };
  if (contacts !== contactIds.length) return { attendeeIds: "Een contactpersoon hoort niet bij de klant" };
  return null;
}


function refresh(companyId: string, dealId?: string | null, id?: string) {
  revalidatePath("/meetings");
  revalidatePath("/");
  revalidatePath(`/klanten/${companyId}`);
  if (dealId) revalidatePath(`/trajecten/${dealId}`);
  if (id) revalidatePath(`/meetings/${id}`);
}

export async function createMeeting(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = meetingSchema.safeParse(readForm(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const bad = await checkRelations(d);
  if (bad) return { errors: bad };

  // Is er al een automatisch opgeslagen concept, maak dat dan definitief i.p.v. een tweede verslag.
  const draftId = String(formData.get("draftId") ?? "");
  const draft = draftId ? await prisma.meeting.findFirst({ where: { id: draftId, isDraft: true }, select: { id: true } }) : null;
  const id = await persistMeeting(draft?.id ?? null, d);
  revalidatePath("/taken");
  refresh(d.companyId, d.dealId, id);
  redirect(`/meetings/${id}?nieuw=1`);
}

export async function updateMeeting(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = meetingSchema.safeParse(readForm(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const bad = await checkRelations(d);
  if (bad) return { errors: bad };

  const existing = await prisma.meeting.findUnique({ where: { id }, select: { companyId: true, dealId: true, isDraft: true } });
  if (!existing) return { message: "Dit verslag bestaat niet meer." };
  await persistMeeting(id, d);
  revalidatePath("/taken");
  refresh(d.companyId, d.dealId, id);
  if (existing.companyId !== d.companyId) refresh(existing.companyId, existing.dealId);
  redirect(existing.isDraft ? `/meetings/${id}?nieuw=1` : `/meetings/${id}`);
}

export async function deleteMeeting(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const m = await prisma.meeting.delete({ where: { id } });
  refresh(m.companyId, m.dealId);
  redirect("/meetings");
}

// Klant-actiepunt afvinken ("Wacht op klant").
export async function toggleActionItem(id: string, done: boolean): Promise<void> {
  const item = await prisma.meetingActionItem.update({ where: { id }, data: { done }, include: { meeting: true } });
  refresh(item.meeting.companyId, item.meeting.dealId, item.meetingId);
}

// Uren registreren voor een meeting; bewaart de koppeling zodat de vraag niet opnieuw komt.
export async function registerMeetingHours(meetingId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  const parsed = timeEntrySchema.safeParse(obj);
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const meeting = await prisma.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) return { message: "Dit verslag bestaat niet meer." };
  if (meeting.timeEntryId) return { message: "Voor dit verslag zijn al uren geregistreerd." };
  const r = await resolveRate(d.companyId, d.dealId);
  if (!r) return { errors: { companyId: "Klant niet gevonden" } };

  await prisma.$transaction(async (tx) => {
    const entry = await tx.timeEntry.create({
      data: { date: d.date, hours: d.hours, description: d.description ?? null, rateUsed: r.rate, companyId: d.companyId, dealId: r.dealId },
    });
    await tx.meeting.update({ where: { id: meetingId }, data: { timeEntryId: entry.id } });
  });
  revalidatePath("/uren");
  revalidatePath("/trajecten");
  refresh(meeting.companyId, meeting.dealId, meetingId);
  return { message: "ok" };
}

// Automatisch concept: mild valideren (alleen een klant is verplicht) en alleen concepten overschrijven.
export async function saveMeetingDraft(draftId: string | null, formData: FormData): Promise<{ id?: string; error?: string }> {
  const raw = readForm(formData);
  const str = (k: string) => String(raw[k] ?? "").trim();
  const companyId = str("companyId");
  if (!companyId) return { error: "Kies eerst een klant." };
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
  if (!company) return { error: "Klant niet gevonden." };

  const parseDate = (v: string): Date | null => {
    if (!v) return null;
    const dt = new Date(v);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const a = toMinutes(str("startTime"));
  const b = toMinutes(str("endTime"));
  const timesOk = a != null && b != null && b > a;
  const form = (MEETING_FORMS as readonly string[]).includes(str("form")) ? str("form") : "ONLINE";
  const platform = (MEETING_PLATFORMS as readonly string[]).includes(str("platform")) ? str("platform") : null;
  const url = /^https?:\/\/\S+$/i.test(str("meetingUrl")) ? str("meetingUrl") : null;

  const [department, deal, contacts] = await Promise.all([
    str("departmentId") ? prisma.department.findFirst({ where: { id: str("departmentId"), companyId }, select: { id: true } }) : null,
    str("dealId") ? prisma.deal.findFirst({ where: { id: str("dealId"), companyId }, select: { id: true } }) : null,
    prisma.contact.findMany({ where: { companyId }, select: { id: true } }),
  ]);
  const ok = new Set(contacts.map((c) => c.id));
  const attendeeIds = (raw.attendeeIds as string[]).filter((x) => ok.has(x));
  const items = (raw.actionItems as { description: string; assignee?: string; contactId?: string; deadline?: string }[]).map((it, i) => {
    const assignee = (ASSIGNEES as readonly string[]).includes(it.assignee ?? "") ? (it.assignee as string) : "ME";
    return {
      description: it.description.trim(),
      assignee,
      contactId: assignee === "CONTACT" && it.contactId && ok.has(it.contactId) ? it.contactId : null,
      deadline: parseDate(String(it.deadline ?? "")),
      position: i,
    };
  });
  const isOnsite = form === "ONSITE_CLIENT" || form === "ONSITE_OWN";
  const data = {
    title: str("title") || "Naamloos concept",
    date: parseDate(str("date")) ?? today,
    startTime: timesOk ? str("startTime") : "09:00",
    endTime: timesOk ? str("endTime") : "10:00",
    form,
    platform: form === "ONLINE" ? platform : null,
    meetingUrl: form === "ONLINE" ? url : null,
    location: isOnsite ? str("location") || null : null,
    companyId,
    departmentId: department?.id ?? null,
    dealId: deal?.id ?? null,
    externalAttendees: str("externalAttendees") || null,
    agenda: str("agenda") || null,
    notes: str("notes") || null,
    decisions: str("decisions") || null,
    nextMeetingDate: parseDate(str("nextMeetingDate")),
    isDraft: true,
  };

  if (!draftId) {
    const created = await prisma.meeting.create({
      data: { ...data, attendees: { connect: attendeeIds.map((id) => ({ id })) }, actionItems: { create: items } },
    });
    return { id: created.id };
  }
  const existing = await prisma.meeting.findFirst({ where: { id: draftId, isDraft: true }, select: { id: true } });
  if (!existing) return { error: "Dit concept bestaat niet meer of is al opgeslagen." };
  await prisma.$transaction(async (tx) => {
    await tx.meeting.update({ where: { id: draftId }, data: { ...data, attendees: { set: attendeeIds.map((id) => ({ id })) } } });
    await tx.meetingActionItem.deleteMany({ where: { meetingId: draftId } });
    if (items.length) await tx.meetingActionItem.createMany({ data: items.map((it) => ({ ...it, meetingId: draftId })) });
  });
  return { id: draftId };
}
