const DAY_MS = 86_400_000;
const DAILY_COMPUTER_TARGET = 8;
const MONTH_CAPTION = new Intl.DateTimeFormat('es-BO', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

export interface GanttPrintActivity {
  code: string;
  site: string;
  title: string;
  modality: string;
  plannedStart: Date;
  plannedEnd: Date;
}

interface GanttPrintColumn {
  month: string;
  label: string;
  width: number;
}

interface GanttPrintRow {
  code: string;
  site: string;
  title: string;
  modality: string;
  phase: number;
  blocks: number[];
}

export interface GanttPrintLayout {
  period: string;
  days: number;
  computerPlan: { startsOn: string | null; dailyTarget: number; scheduledDays: number; totalTarget: number };
  columns: GanttPrintColumn[];
  rows: GanttPrintRow[];
}

function buildComputerPlan(chronological: GanttPrintActivity[]): GanttPrintLayout['computerPlan'] {
  let previousEnd = -Infinity;
  let scheduledDays = 0;
  for (const { plannedStart, plannedEnd } of chronological) {
    const start = Math.max(plannedStart.getTime(), previousEnd + DAY_MS);
    const end = plannedEnd.getTime();
    scheduledDays += Math.max(0, (end - start) / DAY_MS + 1);
    previousEnd = Math.max(previousEnd, end);
  }
  return {
    startsOn: chronological[0]?.plannedStart.toISOString().slice(0, 10) ?? null,
    dailyTarget: DAILY_COMPUTER_TARGET,
    scheduledDays,
    totalTarget: scheduledDays * DAILY_COMPUTER_TARGET,
  };
}

function monthCaption(date: Date): string {
  const parts = MONTH_CAPTION.formatToParts(date);
  return parts.filter(({ type }) => type === 'month' || type === 'year').map(({ value }) => value).join(' ');
}

function shortDate(date: Date, includeMonth: boolean): string {
  const day = String(date.getUTCDate()).padStart(2, '0');
  return includeMonth ? `${day}/${String(date.getUTCMonth() + 1).padStart(2, '0')}` : day;
}

function fallbackTitle(title: string): string {
  const words = title.trim().replace(/\s+/g, ' ');
  if (words.length <= 90) return words;
  const limit = words.lastIndexOf(' ', 87);
  return words.slice(0, limit > 0 ? limit : 87) + '…';
}

function matchingLabels(sourceHash: string, input?: string): Record<string, string> {
  if (!input) return {};
  try {
    const config = JSON.parse(input) as { sourceHash?: unknown; titles?: unknown } | null;
    if (config?.sourceHash !== sourceHash || !config.titles || typeof config.titles !== 'object') return {};
    return Object.fromEntries(Object.entries(config.titles).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length <= 160,
    ));
  } catch {
    return {};
  }
}

export function buildGanttPrintLayout(
  activities: GanttPrintActivity[],
  sourceHash: string,
  configuredLabels?: string,
): GanttPrintLayout {
  const labels = matchingLabels(sourceHash, configuredLabels);
  const intervalKey = (activity: GanttPrintActivity) =>
    `${activity.plannedStart.getTime()}/${activity.plannedEnd.getTime()}`;
  const slots = [...new Map(activities.map((activity) => [intervalKey(activity), activity])).values()]
    .sort((a, b) => a.plannedStart.getTime() - b.plannedStart.getTime() ||
      a.plannedEnd.getTime() - b.plannedEnd.getTime());
  const slotIndex = new Map(slots.map((slot, index) => [intervalKey(slot), index]));
  const columns = slots.map(({ plannedStart, plannedEnd }) => {
    const interval = plannedStart.getTime() !== plannedEnd.getTime();
    const crossMonth = monthCaption(plannedStart) !== monthCaption(plannedEnd);
    const label = interval
      ? `${shortDate(plannedStart, crossMonth)}–${shortDate(plannedEnd, crossMonth)}`
      : shortDate(plannedStart, false);
    return { month: monthCaption(plannedStart), label, width: crossMonth ? 8.5 : interval ? 5.2 : 4.15 };
  });
  const rows = activities.map((activity) => {
    const blocks = Array<number>(slots.length).fill(0);
    blocks[slotIndex.get(intervalKey(activity))!] =
      Math.round((activity.plannedEnd.getTime() - activity.plannedStart.getTime()) / DAY_MS) + 1;
    return {
      code: activity.code,
      site: activity.site,
      title: labels[activity.code]?.trim() || fallbackTitle(activity.title),
      modality: activity.modality,
      phase: (Number.parseInt(activity.code, 10) - 1 + 3) % 3,
      blocks,
    };
  });
  const first = slots[0]?.plannedStart;
  const end = activities.reduce<Date | undefined>(
    (latest, entry) => !latest || entry.plannedEnd > latest ? entry.plannedEnd : latest, undefined,
  );
  const startMonth = first ? monthCaption(first) : '';
  const endMonth = end ? monthCaption(end) : '';
  return {
    period: startMonth === endMonth ? startMonth : `${startMonth} a ${endMonth}`,
    days: rows.reduce((total, row) => total + row.blocks.reduce((sum, days) => sum + days, 0), 0),
    computerPlan: buildComputerPlan(slots),
    columns,
    rows,
  };
}
