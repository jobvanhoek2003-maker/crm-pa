import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Zet het wachtwoord van de inlog-gebruiker op SEED_PASSWORD uit .env (zonder demodata).
async function main() {
  const email = (process.env.SEED_EMAIL || "").toLowerCase();
  const password = process.env.SEED_PASSWORD || "";
  if (!email || password.length < 12) {
    throw new Error("Zet in .env een SEED_EMAIL en een SEED_PASSWORD van minstens 12 tekens.");
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.upsert({ where: { email }, update: { passwordHash }, create: { email, passwordHash } });
    console.log(`✓ Wachtwoord ingesteld voor ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
