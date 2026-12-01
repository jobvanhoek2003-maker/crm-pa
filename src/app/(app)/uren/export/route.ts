import { toCsv } from "@/lib/csv";
import { getEntries, parseFilter, amountOf } from "@/lib/time";
import { storedDateStr } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const filter = parseFilter(sp);
  const entries = await getEntries(filter);
  const rows: (string | number)[][] = [
    ["Datum", "Klant", "Traject", "Omschrijving", "Uren", "Tarief", "Bedrag"],
    ...entries.map((e) => [
      storedDateStr(e.date) ?? "",
      e.company.name,
      e.deal?.title ?? "",
      e.description ?? "",
      e.hours,
      e.rateUsed,
      Math.round(amountOf(e) * 100) / 100,
    ]),
  ];
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="uren-${filter.month}.csv"`,
    },
  });
}
