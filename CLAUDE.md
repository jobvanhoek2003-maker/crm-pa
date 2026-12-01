# CRM voor pa — projectnotities voor Claude Code

## Wat is dit
Een eenvoudige CRM-webapp voor één gebruiker (een zzp-adviseur). De app volgt bedrijven (klanten), hun afdelingen en contactpersonen, trajecten (deals) per fase, taken, notities (contactmomenten) en uren.

## Afspraken
- **UI in het Nederlands, code in het Engels.** Nederlandse labels voor enum-waarden staan in `src/lib/labels.ts`.
- **Terminologie-mapping** (code ↔ UI):
  - `Company` ↔ Bedrijf / Klant
  - `Department` ↔ Afdeling (tak)
  - `Contact` ↔ Contactpersoon
  - `Deal` ↔ Traject (opdracht/deal)
  - `Task` ↔ Taak / Opvolging
  - `Activity` ↔ Notitie / Contactmoment
  - `TimeEntry` ↔ Urenregistratie
- Fase-waarden (`Deal.stage`): `LEAD` (Lead), `QUOTE` (Offerte), `ACTIVE` (Lopend), `WON` (Afgerond), `LOST` (Verloren).
- Notitie-soorten (`Activity.kind`): `CALL` (Gesprek), `PHONE` (Telefoon), `EMAIL` (E-mail), `MEETING` (Afspraak), `OTHER` (Overig).
- Mutaties (aanmaken/bewerken/verwijderen) gebeuren via **Server Actions** in `src/actions/*.ts`. Validatie via Zod-schema's in `src/lib/validators.ts` (werken client- en serverzijdig).
- Datums en bedragen worden opgemaakt via helpers in `src/lib/format.ts` (NL-notatie).
- Bij `TimeEntry` wordt het gehanteerde tarief als `rateUsed` opgeslagen, zodat tariefwijzigingen oude registraties niet veranderen.
- Verwijderen van een bedrijf verwijdert ook de gekoppelde afdelingen, contacten, trajecten, taken, notities en uren (zie `onDelete: Cascade` in `prisma/schema.prisma`). De UI waarschuwt daar expliciet voor.

## Commands
- `npm run dev` — start de dev-server (http://localhost:3000)
- `npm run build` / `npm start` — productiebuild
- `npm run db:migrate` — maak/apply migratie na schemawijziging
- `npm run db:reset` — leeg de database en seed opnieuw (vraagt bevestiging)
- `npm run db:seed` — alleen seed draaien
- `npm run db:studio` — Prisma Studio om data in te zien
- `npm run db:clear-demo` — verwijder demo-klanten (naam begint met "[DEMO]") incl. alles wat eraan hangt
- `npm run lint`

## Structuur
- `prisma/` — schema, migraties, seed/clear-demo scripts
- `prisma.config.ts` — Prisma 7 config (datasource-URL en schemapad)
- `src/app/` — routes (App Router). `(app)/` is de ingelogde ruimte, `(auth)/` voor /login
- `src/actions/` — Server Actions per entiteit
- `src/components/` — UI, forms, kanban, zijbalk, quick actions
- `src/lib/` — `db.ts` (Prisma client singleton), `auth.ts`, `format.ts`, `labels.ts`, `validators.ts`, `csv.ts`

## Later naar PostgreSQL
Wijzig in `prisma/schema.prisma` de `provider` naar `postgresql`, en zet `DATABASE_URL` in `.env` op de Postgres-URL. `prisma.config.ts` hoeft niet aangepast (leest dezelfde env var). Draai `npm run db:migrate deploy` in de doelomgeving.
