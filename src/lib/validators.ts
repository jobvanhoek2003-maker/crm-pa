import { z } from "zod";
import { ACTIVITY_KINDS, DEAL_STAGES } from "./labels";

// --- helpers ---

// Lege string → undefined, zodat optionele velden niet als "" worden opgeslagen.
const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const optionalUrl = optionalString.refine(
  (v) => !v || /^https?:\/\/.+/i.test(v) || /^[\w.-]+\.[a-z]{2,}/i.test(v),
  "Vul een geldige URL in (bijv. https://voorbeeld.nl)"
);

const optionalEmail = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional()
  .refine(
    (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    "Vul een geldig e-mailadres in"
  );

// Accepteert "1,5" / "1.5" / "€ 1.250,50" / lege string.
// Met een komma: NL-notatie (punten = duizendtallen, komma = decimaal).
// Zonder komma: een punt is het decimaalteken ("1.5" = 1,5).
export function parseDecimal(raw: unknown): number | undefined {
  if (raw == null) return undefined;
  const s = String(raw).replace(/[€\s]/g, "");
  if (!s) return undefined;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

const optionalDecimal = z.preprocess(
  (v) => parseDecimal(v),
  z.number({ error: "Vul een geldig getal in" }).nonnegative("Mag niet negatief zijn").optional()
);
// Leeg veld telt als 0 (bijv. standaard uurtarief nog niet bekend).
const moneyOrZero = z.preprocess(
  (v) => parseDecimal(v) ?? 0,
  z.number({ error: "Vul een geldig bedrag in" }).nonnegative("Mag niet negatief zijn")
);

const optionalDate = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim();
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}, z.date().optional());

// --- schemas ---

export const companySchema = z.object({
  name: z.string().trim().min(1, "Naam is verplicht"),
  website: optionalUrl,
  address: optionalString,
  defaultHourlyRate: moneyOrZero,
  notes: optionalString,
});
export type CompanyInput = z.input<typeof companySchema>;

export const departmentSchema = z.object({
  companyId: z.string().min(1, "Bedrijf is verplicht"),
  name: z.string().trim().min(1, "Naam is verplicht"),
  description: optionalString,
});

export const contactSchema = z.object({
  companyId: z.string().min(1, "Bedrijf is verplicht"),
  departmentId: optionalString,
  name: z.string().trim().min(1, "Naam is verplicht"),
  role: optionalString,
  email: optionalEmail,
  phone: optionalString,
  notes: optionalString,
});

export const dealSchema = z.object({
  companyId: z.string().min(1, "Bedrijf is verplicht"),
  departmentId: optionalString,
  title: z.string().trim().min(1, "Titel is verplicht"),
  stage: z.enum(DEAL_STAGES).default("LEAD"),
  value: optionalDecimal,
  hourlyRate: optionalDecimal,
  startDate: optionalDate,
  endDate: optionalDate,
  description: optionalString,
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Titel is verplicht"),
  deadline: optionalDate,
  done: z.coerce.boolean().optional(),
  companyId: optionalString,
  contactId: optionalString,
  dealId: optionalString,
});

export const activitySchema = z.object({
  date: optionalDate,
  kind: z.enum(ACTIVITY_KINDS).default("CALL"),
  text: z.string().trim().min(1, "Tekst is verplicht"),
  companyId: z.string().min(1, "Bedrijf is verplicht"),
  departmentId: optionalString,
  contactId: optionalString,
  dealId: optionalString,
});

export const timeEntrySchema = z.object({
  date: z.preprocess((v) => {
    const s = String(v ?? "").trim();
    if (!s) return "missing";
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? "invalid" : d;
  }, z.date({ error: "Datum is verplicht" })),
  hours: z.preprocess((v) => parseDecimal(v), z.number({ error: "Aantal uren is verplicht" }).positive("Uren moeten groter dan 0 zijn")),
  description: optionalString,
  companyId: z.string().min(1, "Bedrijf is verplicht"),
  dealId: optionalString,
});

// --- form-error helpers ---

export type FormState = {
  errors?: Record<string, string>;
  message?: string;
};

export function zodErrorsToFormErrors(
  err: z.ZodError
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
