"use server";

import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/session";
import type { FormState } from "@/lib/validators";

// Eenvoudige rem op gokken: max 5 mislukte pogingen per e-mailadres per 15 minuten
// (in het geheugen van de server; genoeg voor één gebruiker).
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

// Vaste hash zodat het controleren even lang duurt als het e-mailadres niet bestaat.
const DUMMY_HASH = bcrypt.hashSync("niet-het-wachtwoord", 10);

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { message: "Vul e-mailadres en wachtwoord in." };

  const now = Date.now();
  const rec = attempts.get(email);
  if (rec && now - rec.first < WINDOW_MS && rec.count >= MAX_ATTEMPTS) {
    return { message: "Te veel mislukte pogingen. Probeer het over een kwartier opnieuw." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    const fresh = !rec || now - rec.first >= WINDOW_MS;
    attempts.set(email, { count: fresh ? 1 : rec.count + 1, first: fresh ? now : rec.first });
    return { message: "E-mailadres of wachtwoord klopt niet." };
  }

  attempts.delete(email);
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(SESSION_COOKIE, await signSession(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
