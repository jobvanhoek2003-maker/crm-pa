import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

// Seed-script. Draait via `npm run db:seed` of automatisch na `prisma migrate reset`.
// Alle demo-content krijgt het voorvoegsel "[DEMO]" zodat `npm run db:clear-demo`
// die later gericht kan verwijderen (ingevuld in een latere stap).

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({
      url: process.env.DATABASE_URL ?? "file:./dev.db",
    }),
  });

  try {
    const email = process.env.SEED_EMAIL || "pa@voorbeeld.nl";
    const password = process.env.SEED_PASSWORD || "demo1234";
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash },
    });

    console.log(`✓ Gebruiker klaargezet: ${email}`);
    console.log(
      "  (wachtwoord uit SEED_PASSWORD; zie .env — pas aan vóór productie)"
    );
    console.log(
      "  Demo-content voor klanten/trajecten/uren wordt in een latere bouwstap toegevoegd."
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
