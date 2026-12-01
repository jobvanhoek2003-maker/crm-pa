# CRM voor pa

Een eenvoudige CRM-webapp voor een zzp-adviseur: klanten met afdelingen en contactpersonen, trajecten (deals) op een bord, taken, notities en urenregistratie. De hele app is in het Nederlands. Facturatie en boekhouding zitten er bewust niet in; de uren zijn te exporteren naar CSV.

## Vereisten

- [Node.js](https://nodejs.org) 22 of nieuwer (de LTS-versie is prima)

## Eerste keer starten

Open een terminal in deze map en voer uit:

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open daarna http://localhost:3000 in de browser en log in met:

- E-mail: `pa@voorbeeld.nl`
- Wachtwoord: `demo1234`

(Deze gegevens staan in `.env` onder `SEED_EMAIL` en `SEED_PASSWORD`.)

## Elke volgende keer

```bash
npm run dev
```

Stoppen doe je met `Ctrl + C` in de terminal.

## Demodata

`npm run db:seed` zet drie nep-klanten met afdelingen, contactpersonen, trajecten, taken, notities en uren in de app, zodat je alles kunt uitproberen. Ze beginnen allemaal met **[DEMO]**.

Verwijderen kan met:

```bash
npm run db:clear-demo
```

Dat haalt alleen de demo-klanten weg (met alles wat eraan hangt). Je eigen gegevens en je inlog blijven staan. Opnieuw `npm run db:seed` draaien vervangt de demodata door een verse set.

## Handige commando's

| Commando | Wat het doet |
| --- | --- |
| `npm run dev` | Start de app (http://localhost:3000) |
| `npm run db:studio` | Opent een scherm om de database direct in te zien |
| `npm run db:migrate` | Past de database aan na een wijziging in `prisma/schema.prisma` |
| `npm run db:reset` | Wist **alle** gegevens en begint opnieuw (vraagt bevestiging) |
| `npm run build` en `npm start` | Productieversie draaien |

## Inlog en wachtwoord

- Er is één gebruiker. Het wachtwoord wijzig je door `SEED_PASSWORD` in `.env` aan te passen en `npm run db:seed` te draaien (dit overschrijft ook de demodata, dus doe dit liever vóór je echte gegevens invoert, of draai daarna niets anders).
- Na 5 foute pogingen is inloggen 15 minuten geblokkeerd.
- Voordat de app online komt: zet in `.env` een eigen, lang `SESSION_SECRET` (maak er een met `openssl rand -base64 48`) en kies een sterk wachtwoord. Zolang `SESSION_SECRET` nog de voorbeeldwaarde heeft, weigert de productieversie te starten.

## Back-up en privacy

De gegevens staan in één bestand: `dev.db` in deze map. Kopieer dat bestand regelmatig naar een veilige plek (stop de app eerst voor een betrouwbare kopie). Het bevat klantgegevens, dus bewaar het niet ergens openbaar en deel `.env` nooit.

## Later online zetten (PostgreSQL)

De app draait nu op SQLite. Voor online hosting (bijvoorbeeld Vercel met een PostgreSQL-database):

1. Zet in `prisma/schema.prisma` bij `datasource db` de `provider` op `"postgresql"`.
2. Zet in `.env` `DATABASE_URL` op de PostgreSQL-URL van je host.
3. Vervang in `src/lib/db.ts` en in de scripts in `prisma/` de SQLite-adapter (`@prisma/adapter-better-sqlite3`) door de PostgreSQL-adapter (`@prisma/adapter-pg`).
4. Maak de database aan met `npx prisma migrate deploy` (verwijder eerst de oude SQLite-migratiemap `prisma/migrations` en maak met `npx prisma migrate dev --name init` een nieuwe).

Vraag dit bij voorkeur pas aan Claude Code als alles lokaal goed werkt; die kan het voor je uitvoeren en testen.

## Opbouw (voor als je zelf iets wilt toevoegen)

- `prisma/schema.prisma`: het datamodel
- `src/app/(app)/`: de pagina's (overzicht, klanten, trajecten, uren, taken)
- `src/actions/`: aanmaken, wijzigen en verwijderen per onderdeel
- `src/components/`: formulieren, het trajectenbord en herbruikbare onderdelen
- `src/lib/`: hulpfuncties (datum- en bedragnotatie, labels, validatie, inloggen)
- `CLAUDE.md`: korte projectbeschrijving voor Claude Code

Een nieuwe functie vragen kan gericht, bijvoorbeeld: "Voeg aan Contactpersoon een veld LinkedIn toe en toon dat op de klantpagina."
