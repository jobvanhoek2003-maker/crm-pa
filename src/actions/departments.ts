"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  departmentSchema,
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

export async function createDepartment(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = departmentSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const { companyId, name, description } = parsed.data;
  await prisma.department.create({
    data: { companyId, name, description: description ?? null },
  });
  revalidatePath(`/klanten/${companyId}`);
  return { message: "ok" };
}

export async function updateDepartment(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = departmentSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const { companyId, name, description } = parsed.data;
  await prisma.department.update({
    where: { id },
    data: { name, description: description ?? null },
  });
  revalidatePath(`/klanten/${companyId}`);
  return { message: "ok" };
}

export async function deleteDepartment(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const companyId = String(formData.get("companyId") ?? "");
  if (!id) return;
  await prisma.department.delete({ where: { id } });
  if (companyId) revalidatePath(`/klanten/${companyId}`);
}
