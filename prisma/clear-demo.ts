import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

// Verwijdert alle rijen die door het seed-script zijn aangemaakt.
// Herkenning: text/omschrijving/naam begint met "[DEMO]".
// (Het seed-script zelf wordt in een latere bouwstap uitgebreid met content.)

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({
      url: process.env.DATABASE_URL ?? "file:./dev.db",
    }),
  });

  try {
    const results = await prisma.$transaction([
      prisma.timeEntry.deleteMany({
        where: { description: { startsWith: "[DEMO]" } },
      }),
      prisma.activity.deleteMany({
        where: { text: { startsWith: "[DEMO]" } },
      }),
      prisma.task.deleteMany({
        where: { title: { startsWith: "[DEMO]" } },
      }),
      prisma.deal.deleteMany({
        where: { title: { startsWith: "[DEMO]" } },
      }),
      prisma.contact.deleteMany({
        where: { name: { startsWith: "[DEMO]" } },
      }),
      prisma.department.deleteMany({
        where: { name: { startsWith: "[DEMO]" } },
      }),
      prisma.company.deleteMany({
        where: { name: { startsWith: "[DEMO]" } },
      }),
    ]);
    const total = results.reduce((s, r) => s + r.count, 0);
    console.log(`✓ Verwijderd: ${total} demo-rijen`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
