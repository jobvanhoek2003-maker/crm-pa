import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getFormCompanies } from "@/lib/options";
import { storedDateStr } from "@/lib/dates";
import { MeetingForm } from "@/components/meetings/MeetingForm";
import { updateMeeting } from "@/actions/meetings";

export const dynamic = "force-dynamic";

export default async function MeetingBewerkenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await prisma.meeting.findUnique({
    where: { id },
    include: { attendees: { select: { id: true } }, actionItems: { orderBy: { position: "asc" } } },
  });
  if (!m) notFound();
  const companies = await getFormCompanies();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Meetingverslag bewerken</h1>
      <MeetingForm
        companies={companies}
        action={updateMeeting.bind(null, m.id)}
        cancelHref={`/meetings/${m.id}`}
        submitLabel={m.isDraft ? "Verslag opslaan" : "Wijzigingen opslaan"}
        autosave={m.isDraft}
        draftId={m.isDraft ? m.id : undefined}
        defaults={{
          title: m.title,
          date: storedDateStr(m.date) ?? "",
          startTime: m.startTime,
          endTime: m.endTime,
          form: m.form,
          platform: m.platform,
          meetingUrl: m.meetingUrl,
          location: m.location,
          companyId: m.companyId,
          departmentId: m.departmentId,
          dealId: m.dealId,
          attendeeIds: m.attendees.map((a) => a.id),
          externalAttendees: m.externalAttendees,
          agenda: m.agenda,
          notes: m.notes,
          decisions: m.decisions,
          nextMeetingDate: storedDateStr(m.nextMeetingDate),
          actionItems: m.actionItems.map((a) => ({
            id: a.id,
            description: a.description,
            assignee: a.assignee,
            contactId: a.contactId ?? "",
            deadline: storedDateStr(a.deadline) ?? "",
          })),
        }}
      />
    </div>
  );
}
