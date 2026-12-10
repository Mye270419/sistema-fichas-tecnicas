import { Prisma } from '@prisma/client';

export const ACTIVITY_SELECT = {
  id: true,
  scheduleId: true,
  code: true,
  site: true,
  title: true,
  modality: true,
  plannedStart: true,
  plannedEnd: true,
} satisfies Prisma.MaintenanceScheduleActivitySelect;

export type ActivityRow = Prisma.MaintenanceScheduleActivityGetPayload<{ select: typeof ACTIVITY_SELECT }>;

export function toScheduleActivity(activity: ActivityRow) {
  return {
    ...activity,
    plannedStart: activity.plannedStart.toISOString().slice(0, 10),
    plannedEnd: activity.plannedEnd.toISOString().slice(0, 10),
  };
}

export function activityChange(before: ActivityRow | null, after: ActivityRow | null): Prisma.InputJsonObject {
  if (before?.id === after?.id) return {};
  return { scheduleActivity: {
    before: before ? toScheduleActivity(before) : null,
    after: after ? toScheduleActivity(after) : null,
  } };
}
