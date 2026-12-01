"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { activitySchema, type FormState, zodErrorsToFormErrors } from "@/lib/validators";

function toObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  return obj;
}

function refresh(companyId: string) {
  revalidatePath("/");
  revalidatePath(`/klanten/${companyId}`);
}

function toData(d: ReturnType<typeof activitySchema.parse>) {
  return {
    date: d.date ?? new Date(),
    kind: d.kind,
    text: d.text,
    companyId: d.companyId,
    departmentId: d.departmentId ?? null,
    contactId: d.contactId ?? null,
    dealId: d.dealId ?? null,
  };
}

export async function createActivity(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = activitySchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  await prisma.activity.create({ data: toData(parsed.data) });
  refresh(parsed.data.companyId);
  return { message: "ok" };
}

export async function updateActivity(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = activitySchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  await prisma.activity.update({ where: { id }, data: toData(parsed.data) });
  refresh(parsed.data.companyId);
  return { message: "ok" };
}

export async function deleteActivity(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const a = await prisma.activity.delete({ where: { id } });
  refresh(a.companyId);
}
