"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { resolveRate } from "@/lib/time";
import { syncMeetingTasks } from "@/lib/meetingSync";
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

function meetingData(d: Parsed) {
  return {
    title: d.title,
    date: d.date,
    startTime: d.startTime,
    endTime: d.endTime,
    form: d.form,
    platform: d.form === "ONLINE" ? (d.platform ?? null) : null,
    meetingUrl: d.form === "ONLINE" ? (d.meetingUrl ?? null) : null,
    location: d.form === "ONSITE_CLIENT" || d.form === "ONSITE_OWN" ? (d.location ?? null) : null,
    companyId: d.companyId,
    departmentId: d.departmentId ?? null,
    dealId: d.dealId ?? null,
    externalAttendees: d.externalAttendees ?? null,
    agenda: d.agenda ?? null,
    notes: d.notes ?? null,
    decisions: d.decisions ?? null,
    nextMeetingDate: d.nextMeetingDate ?? null,
  };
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

  const meeting = await prisma.$transaction(async (tx) => {
    const created = await tx.meeting.create({
      data: {
        ...meetingData(d),
        attendees: { connect: d.attendeeIds.map((id) => ({ id })) },
        actionItems: {
          create: d.actionItems.map((a, i) => ({
            description: a.description,
            assignee: a.assignee,
            contactId: a.assignee === "CONTACT" ? (a.contactId ?? null) : null,
            deadline: a.deadline ?? null,
            position: i,
          })),
        },
      },
    });
    await syncMeetingTasks(tx, created.id);
    return created;
  });
  revalidatePath("/taken");
  refresh(d.companyId, d.dealId, meeting.id);
  redirect(`/meetings/${meeting.id}?nieuw=1`);
}

export async function updateMeeting(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = meetingSchema.safeParse(readForm(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const bad = await checkRelations(d);
  if (bad) return { errors: bad };

  const existing = await prisma.meeting.findUnique({ where: { id }, include: { actionItems: true } });
  if (!existing) return { message: "Dit verslag bestaat niet meer." };

  await prisma.$transaction(async (tx) => {
    await tx.meeting.update({
      where: { id },
      data: { ...meetingData(d), attendees: { set: d.attendeeIds.map((cid) => ({ id: cid })) } },
    });
    // actiepunten afstemmen: bestaande (met id) bijwerken, nieuwe toevoegen, verwijderde weghalen
    const keep = new Set(d.actionItems.map((a) => a.id).filter((x): x is string => !!x));
    const mine = new Set(existing.actionItems.map((a) => a.id));
    const removed = existing.actionItems.filter((a) => !keep.has(a.id));
    const removedTaskIds = removed.map((a) => a.taskId).filter((x): x is string => !!x);
    await tx.meetingActionItem.deleteMany({ where: { meetingId: id, id: { notIn: [...keep] } } });
    if (removedTaskIds.length) await tx.task.deleteMany({ where: { id: { in: removedTaskIds } } });
    for (const [i, a] of d.actionItems.entries()) {
      const data = {
        description: a.description,
        assignee: a.assignee,
        contactId: a.assignee === "CONTACT" ? (a.contactId ?? null) : null,
        deadline: a.deadline ?? null,
        position: i,
      };
      if (a.id && mine.has(a.id)) await tx.meetingActionItem.update({ where: { id: a.id }, data });
      else await tx.meetingActionItem.create({ data: { ...data, meetingId: id } });
    }
    await syncMeetingTasks(tx, id);
  });
  revalidatePath("/taken");
  refresh(d.companyId, d.dealId, id);
  if (existing.companyId !== d.companyId) refresh(existing.companyId, existing.dealId);
  redirect(`/meetings/${id}`);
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
