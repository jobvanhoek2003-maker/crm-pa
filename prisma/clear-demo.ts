import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// Verwijdert de demodata uit het seed-script: alle klanten waarvan de naam met
// "[DEMO]" begint, inclusief afdelingen, contactpersonen, trajecten, taken,
// notities en uren (die hangen eraan en verdwijnen mee). Eigen gegevens en de
// inlog-gebruiker blijven staan.

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
  });

  try {
    const { count } = await prisma.company.deleteMany({
      where: { name: { startsWith: "[DEMO]" } },
    });
    // Losse demotaken zonder klant (niet door seed aangemaakt, maar voor de zekerheid)
    const tasks = await prisma.task.deleteMany({ where: { title: { startsWith: "[DEMO]" } } });
    console.log(`✓ Verwijderd: ${count} demo-klanten en ${tasks.count} losse demo-taken (plus alles wat eraan hing)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
