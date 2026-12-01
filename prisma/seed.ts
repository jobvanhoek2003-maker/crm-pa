import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

// Seed-script (`npm run db:seed`): maakt de inlog-gebruiker aan en vult de app
// met duidelijk nep-demodata. Alle demo-klanten beginnen met "[DEMO]"; alles wat
// daaraan hangt (afdelingen, contacten, trajecten, taken, notities, uren) verdwijnt
// mee met `npm run db:clear-demo`. Opnieuw draaien vervangt de demodata.

const DEMO = "[DEMO] ";

// Datum als UTC-middernacht, n dagen vanaf vandaag.
function day(n: number): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
  });

  try {
    const email = (process.env.SEED_EMAIL || "pa@voorbeeld.nl").toLowerCase();
    const password = process.env.SEED_PASSWORD || "demo1234";
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash },
    });
    console.log(`✓ Gebruiker klaargezet: ${email}`);

    await prisma.company.deleteMany({ where: { name: { startsWith: DEMO } } });

    // --- Klant 1: bakkerij ---
    const bakkerij = await prisma.company.create({
      data: {
        name: `${DEMO}Voorbeeld Bakkerij B.V.`,
        website: "https://voorbeeldbakkerij.example",
        address: "Broodstraat 1\n1011 AB Amsterdam",
        defaultHourlyRate: 95,
        notes: "Familiebedrijf met 3 winkels en een groothandel. Wil sneller offertes kunnen maken.",
      },
    });
    const bakVerkoop = await prisma.department.create({
      data: { companyId: bakkerij.id, name: "Verkoop", description: "Winkels en groothandel" },
    });
    const bakProductie = await prisma.department.create({
      data: { companyId: bakkerij.id, name: "Productie", description: "Bakkerij en planning" },
    });
    const anna = await prisma.contact.create({
      data: { companyId: bakkerij.id, departmentId: bakVerkoop.id, name: "Anna de Vries", role: "Verkoopmanager", email: "anna@voorbeeldbakkerij.example", phone: "06 12345678" },
    });
    await prisma.contact.create({
      data: { companyId: bakkerij.id, departmentId: bakProductie.id, name: "Bram Jansen", role: "Productieleider", email: "bram@voorbeeldbakkerij.example" },
    });
    const bakSales = await prisma.deal.create({
      data: { companyId: bakkerij.id, departmentId: bakVerkoop.id, title: "Salesproces groothandel", stage: "ACTIVE", value: 8500, startDate: day(-30), endDate: day(60), description: "Intakegesprekken, procesanalyse en nieuwe offerteflow." },
    });
    await prisma.deal.create({
      data: { companyId: bakkerij.id, departmentId: bakProductie.id, title: "Productieplanning", stage: "QUOTE", value: 6000, hourlyRate: 110 },
    });

    // --- Klant 2: logistiek ---
    const logistiek = await prisma.company.create({
      data: {
        name: `${DEMO}Demo Logistiek`,
        website: "https://demologistiek.example",
        address: "Havenweg 12\n3011 CD Rotterdam",
        defaultHourlyRate: 85,
      },
    });
    const logPlanning = await prisma.department.create({
      data: { companyId: logistiek.id, name: "Planning" },
    });
    const logKlant = await prisma.department.create({
      data: { companyId: logistiek.id, name: "Klantenservice" },
    });
    const sanne = await prisma.contact.create({
      data: { companyId: logistiek.id, departmentId: logPlanning.id, name: "Sanne Visser", role: "Hoofd Planning", email: "sanne@demologistiek.example", phone: "06 87654321" },
    });
    await prisma.contact.create({
      data: { companyId: logistiek.id, departmentId: logKlant.id, name: "Thijs Bakker", role: "Teamleider", email: "thijs@demologistiek.example" },
    });
    const logProces = await prisma.deal.create({
      data: { companyId: logistiek.id, departmentId: logKlant.id, title: "Klantcontactproces", stage: "ACTIVE", value: 4200, startDate: day(-14) },
    });
    await prisma.deal.create({
      data: { companyId: logistiek.id, departmentId: logPlanning.id, title: "Capaciteitsplanning", stage: "LEAD", value: 9000 },
    });
    await prisma.deal.create({
      data: { companyId: logistiek.id, title: "Procesaudit", stage: "WON", value: 3000, startDate: day(-90), endDate: day(-45) },
    });

    // --- Klant 3: winkel ---
    const winkel = await prisma.company.create({
      data: {
        name: `${DEMO}Testwinkel Noord`,
        address: "Marktplein 5\n9711 EF Groningen",
        defaultHourlyRate: 80,
        notes: "Nog in oriënterende fase.",
      },
    });
    const wiebe = await prisma.contact.create({
      data: { companyId: winkel.id, name: "Wiebe Smit", role: "Eigenaar", email: "wiebe@testwinkel.example" },
    });
    await prisma.deal.create({
      data: { companyId: winkel.id, title: "Webshop-proces", stage: "LOST", value: 2500 },
    });

    // --- Taken ---
    const tasks = [
      { title: "Offerte productieplanning opvolgen", deadline: day(-3), companyId: bakkerij.id, contactId: anna.id },
      { title: "Procesanalyse terugkoppelen", deadline: day(0), companyId: bakkerij.id, dealId: bakSales.id },
      { title: "Workshop klantcontact voorbereiden", deadline: day(2), companyId: logistiek.id, dealId: logProces.id },
      { title: "Voorstel capaciteitsplanning sturen", deadline: day(10), companyId: logistiek.id, contactId: sanne.id },
      { title: "Terugbellen over webshop", deadline: day(14), companyId: winkel.id, contactId: wiebe.id },
      { title: "Evaluatie procesaudit plannen", deadline: day(-20), companyId: logistiek.id, done: true },
    ];
    for (const t of tasks) await prisma.task.create({ data: t });

    // --- Notities ---
    const notes = [
      { date: day(-1), kind: "CALL", text: "Kennismaking met Anna: pijnpunt is de trage offerteflow naar groothandelsklanten.", companyId: bakkerij.id, departmentId: bakVerkoop.id, contactId: anna.id, dealId: bakSales.id },
      { date: day(-6), kind: "MEETING", text: "Workshop met planning: huidige werkwijze in kaart gebracht.", companyId: logistiek.id, departmentId: logPlanning.id, contactId: sanne.id },
      { date: day(-9), kind: "EMAIL", text: "Offerte productieplanning verstuurd.", companyId: bakkerij.id, departmentId: bakProductie.id },
      { date: day(-15), kind: "PHONE", text: "Wiebe wil eerst de kosten van een webshop weten, belt later terug.", companyId: winkel.id, contactId: wiebe.id },
      { date: day(-21), kind: "OTHER", text: "Netwerkborrel: Thijs gesproken over klantcontact.", companyId: logistiek.id, departmentId: logKlant.id },
    ];
    for (const n of notes) await prisma.activity.create({ data: n });

    // --- Uren (rateUsed = tarief van traject, anders klant) ---
    const entries = [
      { d: 0, h: 2, desc: "Intake en procesanalyse", c: bakkerij, deal: bakSales, rate: 95 },
      { d: 0, h: 3.5, desc: "Interviews verkoopteam", c: bakkerij, deal: bakSales, rate: 95 },
      { d: -8, h: 1.5, desc: "Voorbereiding offerte", c: bakkerij, deal: null, rate: 95 },
      { d: -2, h: 4, desc: "Workshop klantcontact", c: logistiek, deal: logProces, rate: 85 },
      { d: -6, h: 2.75, desc: "Workshop planning", c: logistiek, deal: null, rate: 85 },
      { d: -10, h: 1, desc: "Terugkoppeling audit", c: logistiek, deal: null, rate: 85 },
      { d: -12, h: 3, desc: "Procesbeschrijving schrijven", c: bakkerij, deal: bakSales, rate: 95 },
      { d: -20, h: 5, desc: "Analyse klantcontactproces", c: logistiek, deal: logProces, rate: 85 },
      { d: -28, h: 2, desc: "Kennismakingsgesprek", c: bakkerij, deal: null, rate: 95 },
      { d: -35, h: 6, desc: "Audit afronding", c: logistiek, deal: null, rate: 85 },
    ];
    for (const e of entries) {
      await prisma.timeEntry.create({
        data: { date: day(e.d), hours: e.h, description: e.desc, rateUsed: e.rate, companyId: e.c.id, dealId: e.deal?.id ?? null },
      });
    }

    console.log("✓ Demodata aangemaakt (3 klanten). Verwijderen kan met: npm run db:clear-demo");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
