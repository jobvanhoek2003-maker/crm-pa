"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DEAL_STAGES, type DealStage } from "@/lib/labels";
import {
  dealSchema,
  type FormState,
  zodErrorsToFormErrors,
} from "@/lib/validators";

function toObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") obj[k] = v;
  }
  return obj;
}

function refresh(companyId?: string) {
  revalidatePath("/trajecten");
  revalidatePath("/");
  if (companyId) revalidatePath(`/klanten/${companyId}`);
}

export async function createDeal(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = dealSchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  await prisma.deal.create({
    data: {
      companyId: d.companyId,
      departmentId: d.departmentId ?? null,
      title: d.title,
      stage: d.stage,
      value: d.value ?? null,
      hourlyRate: d.hourlyRate ?? null,
      startDate: d.startDate ?? null,
      endDate: d.endDate ?? null,
      description: d.description ?? null,
    },
  });
  refresh(d.companyId);
  return { message: "ok" };
}

export async function updateDeal(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = dealSchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  const d = parsed.data;
  await prisma.deal.update({
    where: { id },
    data: {
      companyId: d.companyId,
      departmentId: d.departmentId ?? null,
      title: d.title,
      stage: d.stage,
      value: d.value ?? null,
      hourlyRate: d.hourlyRate ?? null,
      startDate: d.startDate ?? null,
      endDate: d.endDate ?? null,
      description: d.description ?? null,
    },
  });
  refresh(d.companyId);
  return { message: "ok" };
}

export async function moveDeal(id: string, stage: DealStage): Promise<void> {
  if (!DEAL_STAGES.includes(stage)) return;
  const deal = await prisma.deal.update({ where: { id }, data: { stage } });
  refresh(deal.companyId);
}

export async function deleteDeal(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const deal = await prisma.deal.delete({ where: { id } });
  refresh(deal.companyId);
  const redirectTo = String(formData.get("redirectTo") ?? "");
  if (redirectTo.startsWith("/") && !redirectTo.startsWith("//")) redirect(redirectTo);
}
