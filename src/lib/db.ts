import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma 7 vereist een driver-adapter. De PostgreSQL-URL komt uit .env (DATABASE_URL).
function makeClient() {
  // Tolerant voor een per ongeluk meegekopieerde "DATABASE_URL=", aanhalingstekens of spaties.
  const connectionString = (process.env.DATABASE_URL ?? "")
    .trim()
    .replace(/^DATABASE_URL=/, "")
    .replace(/^["']|["']$/g, "");
  if (!/^postgres(ql)?:\/\/[^/]+@[^/]+\//.test(connectionString)) {
    throw new Error("DATABASE_URL ontbreekt of is ongeldig (moet beginnen met postgresql://, zie .env.example).");
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// Singleton zodat `next dev` (hot-reload) geen stapel verbindingen opbouwt.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? makeClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
