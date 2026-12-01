import { getFormCompanies } from "@/lib/options";
import { MeetingForm } from "@/components/meetings/MeetingForm";
import { createMeeting } from "@/actions/meetings";

export const dynamic = "force-dynamic";

export default async function NieuwMeetingverslagPage({
  searchParams,
}: {
  searchParams: Promise<{ companyId?: string; dealId?: string }>;
}) {
  const sp = await searchParams;
  const companies = await getFormCompanies();
  const company = companies.find((c) => c.id === sp.companyId);
  const dealId = company?.deals.some((d) => d.id === sp.dealId) ? sp.dealId : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nieuw meetingverslag</h1>
      {companies.length === 0 ? (
        <p className="text-sm text-slate-500">Maak eerst een klant aan.</p>
      ) : (
        <MeetingForm
          companies={companies}
          action={createMeeting}
          cancelHref={company ? `/klanten/${company.id}` : "/meetings"}
          submitLabel="Verslag opslaan"
          autosave
          defaults={{ companyId: company?.id ?? "", dealId: dealId ?? "", form: "ONLINE", location: "" }}
        />
      )}
    </div>
  );
}
