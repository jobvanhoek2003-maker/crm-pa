"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { taskSchema, type FormState, zodErrorsToFormErrors } from "@/lib/validators";

function toObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  return obj;
}

function refresh(companyId?: string | null) {
  revalidatePath("/taken");
  revalidatePath("/");
  if (companyId) revalidatePath(`/klanten/${companyId}`);
}

function toData(d: ReturnType<typeof taskSchema.parse>) {
  return {
    title: d.title,
    deadline: d.deadline ?? null,
    companyId: d.companyId ?? null,
    contactId: d.contactId ?? null,
    dealId: d.dealId ?? null,
  };
}

export async function createTask(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = taskSchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  await prisma.task.create({ data: toData(parsed.data) });
  refresh(parsed.data.companyId);
  return { message: "ok" };
}

export async function updateTask(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = taskSchema.safeParse(toObject(formData));
  if (!parsed.success) return { errors: zodErrorsToFormErrors(parsed.error) };
  await prisma.task.update({ where: { id }, data: toData(parsed.data) });
  refresh(parsed.data.companyId);
  return { message: "ok" };
}

export async function toggleTask(id: string, done: boolean): Promise<void> {
  const t = await prisma.task.update({ where: { id }, data: { done } });
  refresh(t.companyId);
}

export async function deleteTask(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const t = await prisma.task.delete({ where: { id } });
  refresh(t.companyId);
}
