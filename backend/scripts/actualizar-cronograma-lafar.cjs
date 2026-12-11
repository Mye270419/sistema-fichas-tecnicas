const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { basename, join } = require('node:path');
const { PrismaClient } = require('@prisma/client');
const { readGanttActivities } = require('../dist/schedule/gantt-workbook');
const { buildGanttPrintLayout } = require('../dist/schedule/gantt-print');

const workbookPath = join(__dirname, '../prisma/data/LAFAR-Cronograma-2026-12-16.xlsx');
const workbook = readFileSync(workbookPath);
const sourceHash = createHash('sha256').update(workbook).digest('hex');
const activities = readGanttActivities(workbook);
const plan = buildGanttPrintLayout(activities).computerPlan;
const prisma = new PrismaClient();
const day = 86_400_000;

function matchesSchedule(current, offset) {
  return current.length === activities.length && activities.every((activity, index) => {
    const saved = current[index];
    return saved.code === activity.code &&
      saved.site === activity.site &&
      saved.title === activity.title &&
      saved.modality === activity.modality &&
      saved.position === activity.position &&
      saved.plannedStart.getTime() + offset === activity.plannedStart.getTime() &&
      saved.plannedEnd.getTime() + offset === activity.plannedEnd.getTime();
  });
}

async function updateSchedule() {
  if (plan.startsOn !== '2026-12-16' || plan.dailyTarget !== 8 || plan.scheduledDays !== 23) {
    throw new Error('El Excel debe empezar el 16 de diciembre y contener 23 jornadas de 8 computadoras.');
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(80713)`;
    const current = await tx.maintenanceSchedule.findFirst({
      orderBy: [{ importedAt: 'desc' }, { id: 'desc' }],
      include: { activities: { orderBy: { position: 'asc' } } },
    });
    if (current?.sourceHash === sourceHash && matchesSchedule(current.activities, 0)) {
      return 'vigente';
    }
    if (!current || !matchesSchedule(current.activities, day)) {
      throw new Error('El cronograma activo no coincide con la programación del 15 de diciembre.');
    }

    for (const [index, { plannedStart, plannedEnd }] of activities.entries()) {
      await tx.maintenanceScheduleActivity.update({
        where: { id: current.activities[index].id },
        data: { plannedStart, plannedEnd },
      });
    }
    await tx.maintenanceSchedule.update({
      where: { id: current.id },
      data: { filename: basename(workbookPath), sourceHash, workbook },
    });
    return 'actualizado';
  });

  console.log(JSON.stringify({ resultado: result, ...plan }));
}

updateSchedule().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
