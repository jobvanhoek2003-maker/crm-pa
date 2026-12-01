// CSV voor Nederlandse Excel: puntkomma-gescheiden, komma als decimaal, BOM voor UTF-8.

function cell(v: string | number): string {
  const s = typeof v === "number" ? String(v).replace(".", ",") : v;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number)[][]): string {
  return "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
