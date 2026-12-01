import * as React from "react";

// Toont eenvoudige opmaak: "# " en "## " als kopje, "- " als opsomming. Geen HTML, dus veilig.
export function FormattedText({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: string) => {
    if (list.length) {
      out.push(
        <ul key={`ul-${key}`} className="my-1 list-disc space-y-0.5 pl-5">
          {list.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      );
      list = [];
    }
  };
  text.split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      list.push(bullet[1]);
      return;
    }
    flush(String(i));
    const h2 = /^##\s+(.*)$/.exec(line);
    const h1 = /^#\s+(.*)$/.exec(line);
    if (h2) out.push(<h4 key={i} className="mt-3 text-sm font-semibold text-slate-900">{h2[1]}</h4>);
    else if (h1) out.push(<h3 key={i} className="mt-3 text-base font-semibold text-slate-900">{h1[1]}</h3>);
    else if (line.trim() === "") out.push(<div key={i} className="h-2" />);
    else out.push(<p key={i}>{line}</p>);
  });
  flush("end");
  return <div className="text-sm text-slate-800">{out}</div>;
}
