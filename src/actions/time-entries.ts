"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { timeEntrySchema, type FormState, zodErrorsToFormErrors } from "@/lib/validators";

function toObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  return obj;
}

function refresh(companyId: string) {
  revalidatePath("/uren");
  revalidatePath("/trajecten");
  revalidatePath("/");
  revalidatePath(`/klanten/${companyId}`);
}

// Tarief-snapshot: traject-tarief gaat boven het standaardtarief van de klant.
async function resolveRate(companyId: string, dealId?: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return null;
  let rate = company.defaultHourlyRate;
  let validDealId: string | null = null;
  if (dealId) {
    const deal = await prisma.deal.findUnique({ where: { id: dealId } });
    if (deal && deal.companyId === companyId) {
      validDealId = deal.id;
      if (deal.hourlyRate != null) rate = deal.hourlyRate;
    }
  }
  return { rate, dealId: validDealId };
}

export async function createTimeEntry(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = timeEntrySchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const r = await resolveRate(d.companyId, d.dealId);
  if (!r) return { errors: { companyId: "Klant niet gevonden" } };
  await prisma.timeEntry.create({
    data: {
      date: d.date,
      hours: d.hours,
      description: d.description ?? null,
      rateUsed: r.rate,
      companyId: d.companyId,
      dealId: r.dealId,
    },
  });
  refresh(d.companyId);
  return { message: "ok" };
}

export async function updateTimeEntry(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = timeEntrySchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  const r = await resolveRate(d.companyId, d.dealId);
  if (!r) return { errors: { companyId: "Klant niet gevonden" } };
  await prisma.timeEntry.update({
    where: { id },
    data: {
      date: d.date,
      hours: d.hours,
      description: d.description ?? null,
      rateUsed: r.rate,
      companyId: d.companyId,
      dealId: r.dealId,
    },
  });
  refresh(d.companyId);
  return { message: "ok" };
}

export async function deleteTimeEntry(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const e = await prisma.timeEntry.delete({ where: { id } });
  refresh(e.companyId);
}
