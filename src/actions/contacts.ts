"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  contactSchema,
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

export async function createContact(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = contactSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const {
    companyId,
    departmentId,
    name,
    role,
    email,
    phone,
    notes,
  } = parsed.data;
  await prisma.contact.create({
    data: {
      companyId,
      departmentId: departmentId ?? null,
      name,
      role: role ?? null,
      email: email ?? null,
      phone: phone ?? null,
      notes: notes ?? null,
    },
  });
  revalidatePath(`/klanten/${companyId}`);
  return { message: "ok" };
}

export async function updateContact(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = contactSchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const {
    companyId,
    departmentId,
    name,
    role,
    email,
    phone,
    notes,
  } = parsed.data;
  await prisma.contact.update({
    where: { id },
    data: {
      departmentId: departmentId ?? null,
      name,
      role: role ?? null,
      email: email ?? null,
      phone: phone ?? null,
      notes: notes ?? null,
    },
  });
  revalidatePath(`/klanten/${companyId}`);
  return { message: "ok" };
}

export async function deleteContact(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const companyId = String(formData.get("companyId") ?? "");
  if (!id) return;
  await prisma.contact.delete({ where: { id } });
  if (companyId) revalidatePath(`/klanten/${companyId}`);
}
