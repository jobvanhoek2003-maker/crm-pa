"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Field } from "@/components/ui/Label";
import { login } from "@/actions/auth";
import type { FormState } from "@/lib/validators";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(login, {});
  const [email, setEmail] = useState("");
  return (
    <form action={formAction} className="space-y-4">
      <Field label="E-mailadres" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Wachtwoord" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state.message ? <p className="text-sm text-red-600" role="alert">{state.message}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Bezig…" : "Inloggen"}
      </Button>
    </form>
  );
}
