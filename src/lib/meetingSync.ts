import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

// Houdt taken in de pas met een meetingverslag:
// - actiepunten voor mezelf (ME) -> een Taak met deadline
// - actiepunten voor de klant/contactpersoon -> geen taak (staan als "Wacht op klant")
// - "Volgende afspraak" -> een opvolgtaak op die datum
// Concepten maken geen taken aan; wordt een verslag weer concept of verandert de verdeling, dan verdwijnt de taak.
export async function syncMeetingTasks(tx: Tx, meetingId: string): Promise<void> {
  const m = await tx.meeting.findUnique({
    where: { id: meetingId },
    include: { company: true, actionItems: true },
  });
  if (!m) return;

  for (const item of m.actionItems) {
    const wantsTask = !m.isDraft && item.assignee === "ME";
    if (wantsTask) {
      const data = { title: item.description, deadline: item.deadline, companyId: m.companyId, dealId: m.dealId };
      if (item.taskId) {
        await tx.task.update({ where: { id: item.taskId }, data });
      } else {
        const task = await tx.task.create({ data });
        await tx.meetingActionItem.update({ where: { id: item.id }, data: { taskId: task.id } });
      }
    } else if (item.taskId) {
      await tx.task.delete({ where: { id: item.taskId } });
    }
  }

  const wantsNext = !m.isDraft && !!m.nextMeetingDate;
  if (wantsNext) {
    const data = {
      title: `Volgende afspraak met ${m.company.name}`,
      deadline: m.nextMeetingDate,
      companyId: m.companyId,
      dealId: m.dealId,
    };
    if (m.nextMeetingTaskId) {
      await tx.task.update({ where: { id: m.nextMeetingTaskId }, data });
    } else {
      const task = await tx.task.create({ data });
      await tx.meeting.update({ where: { id: m.id }, data: { nextMeetingTaskId: task.id } });
    }
  } else if (m.nextMeetingTaskId) {
    await tx.task.delete({ where: { id: m.nextMeetingTaskId } });
  }
}
