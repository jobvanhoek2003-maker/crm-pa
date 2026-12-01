import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "crm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 dagen

let keyPromise: Promise<Uint8Array> | null = null;

// Voorkeur: een eigen SESSION_SECRET (minstens 32 tekens). Ontbreekt die of is hij
// onbruikbaar (bijv. verkeerd overgenomen), dan leiden we in productie een geheim af
// van DATABASE_URL, dat al lang en geheim is. Lokaal geven we een duidelijke fout.
function secretKey(): Promise<Uint8Array> {
  keyPromise ??= (async () => {
    const raw = (process.env.SESSION_SECRET ?? "").trim().replace(/^["']|["']$/g, "");
    const usable = raw.length >= 32 && !raw.startsWith("vervang-dit");
    if (usable) return new TextEncoder().encode(raw);

    const db = process.env.DATABASE_URL;
    if (process.env.NODE_ENV === "production" && db) {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`crm-pa-session:${db}`));
      return new Uint8Array(digest);
    }
    throw new Error("SESSION_SECRET ontbreekt of is korter dan 32 tekens (zie .env.example).");
  })();
  return keyPromise;
}

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(await secretKey());
}

export async function verifySession(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await secretKey(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
