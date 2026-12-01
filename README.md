# CRM voor pa

Een eenvoudige CRM-webapp voor een zzp-adviseur: klanten met afdelingen en contactpersonen, trajecten (deals) op een bord, taken, notities en urenregistratie. De hele app is in het Nederlands. Facturatie en boekhouding zitten er bewust niet in; de uren zijn te exporteren naar CSV.

## Vereisten

- [Node.js](https://nodejs.org) 22 of nieuwer (de LTS-versie is prima)
- Een PostgreSQL-database. De makkelijkste manier is een gratis database bij [Neon](https://neon.tech): maak een project aan en kopieer de *connection string*.

## Eerste keer starten

Open een terminal in deze map en voer uit:

```bash
npm install
cp .env.example .env   # vul daarna DATABASE_URL in (zie hierboven)
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open daarna http://localhost:3000 in de browser en log in met:

- E-mail: `pa@voorbeeld.nl`
- Wachtwoord: `demo1234`

(Deze gegevens staan in `.env` onder `SEED_EMAIL` en `SEED_PASSWORD`.)

Lokaal en online gebruiken dezelfde soort database. Gebruik je dezelfde `DATABASE_URL` voor beide, dan zie je op beide plekken dezelfde gegevens.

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
| `npm run db:migrate` | Maakt en past een migratie toe na een wijziging in `prisma/schema.prisma` |
| `npm run db:reset` | Wist **alle** gegevens en begint opnieuw (vraagt bevestiging) |
| `npm run build` en `npm start` | Productieversie draaien |

## Inlog en wachtwoord

- Er is één gebruiker. Het wachtwoord wijzig je door `SEED_PASSWORD` in `.env` aan te passen (minstens 12 tekens) en `npm run db:set-password` te draaien. Dit raakt je gegevens niet.
- Na 5 foute pogingen is inloggen 15 minuten geblokkeerd.
- Voordat de app online komt: zet in `.env` een eigen, lang `SESSION_SECRET` (maak er een met `openssl rand -base64 48`) en kies een sterk wachtwoord. Is `SESSION_SECRET` online niet of niet goed ingesteld, dan leidt de app zelf een geheim af van `DATABASE_URL`. Dat is veilig genoeg, maar een eigen `SESSION_SECRET` blijft de nette keuze.

## Back-up en privacy

De gegevens staan in je PostgreSQL-database (bijv. bij Neon). Neon bewaart automatisch een herstelgeschiedenis, maar maak ook zelf af en toe een back-up (in Neon of met `pg_dump`). De gegevens bevatten klantinformatie: deel `.env` en de `DATABASE_URL` nooit.

## Online zetten (Vercel)

1. Zorg dat de code op GitHub staat en dat je een database hebt (zie Vereisten). Draai eenmalig vanaf je eigen computer, met de `DATABASE_URL` van die database in `.env`:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
   (`db:seed` maakt de inlog aan en ook demodata; verwijder die met `npm run db:clear-demo`.)
2. Maak een account op [vercel.com](https://vercel.com) en kies **Add New → Project**. Importeer de GitHub-repo `crm-pa`.
3. Zet bij **Environment Variables**:
   - `DATABASE_URL`: de connection string van je database
   - `SESSION_SECRET`: een eigen lang geheim (`openssl rand -base64 48`)
4. Klik **Deploy**. Je krijgt een adres als `https://crm-pa.vercel.app`.
5. Log in met het e-mailadres en wachtwoord uit `SEED_EMAIL`/`SEED_PASSWORD`. Kies voor online gebruik een sterk wachtwoord (pas het aan in `.env` en draai `npm run db:set-password`).

Let op: de rem op foute inlogpogingen werkt per serverinstantie en is online dus een lichte bescherming. Gebruik daarom een sterk wachtwoord.

## Opbouw (voor als je zelf iets wilt toevoegen)

- `prisma/schema.prisma`: het datamodel
- `src/app/(app)/`: de pagina's (overzicht, klanten, trajecten, uren, taken)
- `src/actions/`: aanmaken, wijzigen en verwijderen per onderdeel
- `src/components/`: formulieren, het trajectenbord en herbruikbare onderdelen
- `src/lib/`: hulpfuncties (datum- en bedragnotatie, labels, validatie, inloggen)
- `CLAUDE.md`: korte projectbeschrijving voor Claude Code

Een nieuwe functie vragen kan gericht, bijvoorbeeld: "Voeg aan Contactpersoon een veld LinkedIn toe en toon dat op de klantpagina."
