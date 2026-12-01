// Tijdelijke landingspagina voor Stap 1. Wordt in stap 6 vervangen
// door het Dashboard. De echte app-routes komen onder (app)/.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">
          CRM voor pa
        </h1>
        <p className="text-slate-600">
          Stap 1 staat. De basis (Next.js, Prisma, SQLite, Tailwind) is
          klaar. Volgende stap: klanten, afdelingen en contactpersonen.
        </p>
        <div className="rounded-md border border-slate-200 bg-white p-4 text-left text-sm text-slate-600">
          <p className="mb-2 font-medium text-slate-900">Zo test je stap 1:</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Deze pagina is zichtbaar op http://localhost:3000.</li>
            <li>
              Open een extra terminal en start{" "}
              <code className="rounded bg-slate-100 px-1">npx prisma studio</code>{" "}
              — alle tabellen bestaan en zijn leeg.
            </li>
            <li>
              Er staat een <code className="rounded bg-slate-100 px-1">dev.db</code>
              -bestand in de map <code className="rounded bg-slate-100 px-1">prisma/</code>.
            </li>
          </ol>
        </div>
      </div>
    </main>
  );
}
