import { prisma } from "@/lib/db";
import { syncMeetingTasks } from "@/lib/meetingSync";
import type { meetingSchema } from "@/lib/validators";

type MeetingInput = ReturnType<typeof meetingSchema.parse>;

function meetingData(d: MeetingInput) {
  return {
    title: d.title,
    date: d.date,
    startTime: d.startTime,
    endTime: d.endTime,
    form: d.form,
    platform: d.form === "ONLINE" ? (d.platform ?? null) : null,
    meetingUrl: d.form === "ONLINE" ? (d.meetingUrl ?? null) : null,
    location: d.form === "ONSITE_CLIENT" || d.form === "ONSITE_OWN" ? (d.location ?? null) : null,
    companyId: d.companyId,
    departmentId: d.departmentId ?? null,
    dealId: d.dealId ?? null,
    externalAttendees: d.externalAttendees ?? null,
    agenda: d.agenda ?? null,
    notes: d.notes ?? null,
    decisions: d.decisions ?? null,
    nextMeetingDate: d.nextMeetingDate ?? null,
    isDraft: false,
  };
}

// Schrijft een verslag weg (nieuw of bestaand, ook een concept dat definitief wordt) en synchroniseert de taken.
export async function persistMeeting(existingId: string | null, d: MeetingInput): Promise<string> {
  const id = await prisma.$transaction(async (tx) => {
    let meetingId: string;
    if (!existingId) {
      const created = await tx.meeting.create({
        data: {
          ...meetingData(d),
          attendees: { connect: d.attendeeIds.map((cid) => ({ id: cid })) },
          actionItems: {
            create: d.actionItems.map((a, i) => ({
              description: a.description,
              assignee: a.assignee,
              contactId: a.assignee === "CONTACT" ? (a.contactId ?? null) : null,
              deadline: a.deadline ?? null,
              position: i,
            })),
          },
        },
      });
      meetingId = created.id;
    } else {
      meetingId = existingId;
      const existing = await tx.meeting.findUnique({ where: { id: existingId }, include: { actionItems: true } });
      if (!existing) throw new Error("Verslag niet gevonden");
      await tx.meeting.update({
        where: { id: existingId },
        data: { ...meetingData(d), attendees: { set: d.attendeeIds.map((cid) => ({ id: cid })) } },
      });
      // actiepunten afstemmen: bestaande (met id) bijwerken, nieuwe toevoegen, verwijderde (en hun taak) weghalen
      const keep = new Set(d.actionItems.map((a) => a.id).filter((x): x is string => !!x));
      const mine = new Set(existing.actionItems.map((a) => a.id));
      const removed = existing.actionItems.filter((a) => !keep.has(a.id));
      const removedTaskIds = removed.map((a) => a.taskId).filter((x): x is string => !!x);
      await tx.meetingActionItem.deleteMany({ where: { meetingId: existingId, id: { notIn: [...keep] } } });
      if (removedTaskIds.length) await tx.task.deleteMany({ where: { id: { in: removedTaskIds } } });
      for (const [i, a] of d.actionItems.entries()) {
        const data = {
          description: a.description,
          assignee: a.assignee,
          contactId: a.assignee === "CONTACT" ? (a.contactId ?? null) : null,
          deadline: a.deadline ?? null,
          position: i,
        };
        if (a.id && mine.has(a.id)) await tx.meetingActionItem.update({ where: { id: a.id }, data });
        else await tx.meetingActionItem.create({ data: { ...data, meetingId: existingId } });
      }
    }
    await syncMeetingTasks(tx, meetingId);
    return meetingId;
  });
  return id;
}

