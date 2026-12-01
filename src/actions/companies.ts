"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  companySchema,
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

export async function createCompany(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = companySchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const data = parsed.data;
  const created = await prisma.company.create({
    data: {
      name: data.name,
      website: data.website ?? null,
      address: data.address ?? null,
      defaultHourlyRate: data.defaultHourlyRate,
      notes: data.notes ?? null,
    },
  });
  revalidatePath("/klanten");
  revalidatePath("/");
  redirect(`/klanten/${created.id}`);
}

export async function updateCompany(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = companySchema.safeParse(toObject(formData));
  if (!parsed.success) {
    return { errors: zodErrorsToFormErrors(parsed.error) };
  }
  const data = parsed.data;
  await prisma.company.update({
    where: { id },
    data: {
      name: data.name,
      website: data.website ?? null,
      address: data.address ?? null,
      defaultHourlyRate: data.defaultHourlyRate,
      notes: data.notes ?? null,
    },
  });
  revalidatePath("/klanten");
  revalidatePath(`/klanten/${id}`);
  redirect(`/klanten/${id}`);
}

export async function deleteCompany(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.company.delete({ where: { id } });
  revalidatePath("/klanten");
  revalidatePath("/");
  redirect("/klanten");
}
