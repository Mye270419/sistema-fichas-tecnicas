import type { jsPDF } from 'jspdf';
import type { GanttPrintLayout, SchedulePrintReport } from './types';
import { appendSheetReportPages } from './export-sheets';
import { buildExtraValueRows, detailSheetReport } from './sheet-report';

const MARGIN = 26;
const BODY_TOP = 110;
const FOOTER_HEIGHT = 46;
const ACTIVITY_FONT_SIZE = 8.8;
const ACTIVITY_LINE_HEIGHT = ACTIVITY_FONT_SIZE * 1.1;
const MIN_ROW_HEIGHT = 22.5;
const ROW_PADDING = 6;
const COLORS = ['#235A82', '#10766C', '#604875'];
const TINTS = ['#D3E2EF', '#DAF0EB', '#EBE3F0'];

type PrintRow = GanttPrintLayout['rows'][number] & { activityLines: string[]; height: number };

function columnOffsets(doc: jsPDF, columns: GanttPrintLayout['columns']): number[] {
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
  const weights = [6, 21.5, 52, 10.5, ...columns.map((column) => column.width)];
  const totalWeight = weights.reduce((sum, value) => sum + value, 0);
  const offsets = [MARGIN];
  for (const weight of weights) offsets.push(offsets[offsets.length - 1]! + width * weight / totalWeight);
  return offsets;
}

function* paginateRows(doc: jsPDF, rows: GanttPrintLayout['rows'], activityWidth: number): Generator<PrintRow[]> {
  const bodyHeight = doc.internal.pageSize.getHeight() - MARGIN - FOOTER_HEIGHT - BODY_TOP;
  const maxLines = Math.floor((bodyHeight - ROW_PADDING) / ACTIVITY_LINE_HEIGHT);
  let page: PrintRow[] = [];
  let usedHeight = 0;
  for (const row of rows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(ACTIVITY_FONT_SIZE);
    const lines: string[] = doc.splitTextToSize(row.title, activityWidth - ROW_PADDING * 2);
    for (let start = 0; start < lines.length; start += maxLines) {
      const activityLines = lines.slice(start, start + maxLines);
      const height = Math.max(MIN_ROW_HEIGHT, activityLines.length * ACTIVITY_LINE_HEIGHT + ROW_PADDING);
      if (usedHeight + height > bodyHeight) {
        yield page;
        page = [];
        usedHeight = 0;
      }
      page.push({ ...row, activityLines, height });
      usedHeight += height;
    }
  }
  if (page.length) yield page;
}

function drawPage(
  doc: jsPDF,
  layout: GanttPrintLayout,
  rows: PrintRow[],
  columns: GanttPrintLayout['columns'],
  offsets: number[],
  firstColumn: number,
  sheetCount: number,
) {
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;

  function box(x: number, y: number, w: number, h: number, fill: string, grid = false) {
    doc.setFillColor(fill);
    doc.setDrawColor('#D5DEE8');
    doc.setLineWidth(0.35);
    doc.rect(x, y, w, h, grid ? 'FD' : 'F');
  }

  function label(
    value: string | string[], x: number, y: number, w: number, h: number,
    size: number, color: string, bold = false, centered = false, limit = 2,
  ) {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
    const padding = centered ? 2 : 6;
    const available = w - padding * 2;
    const lines: string[] = typeof value === 'string' ? doc.splitTextToSize(value, available) : value;
    if (typeof value === 'string' && lines.length > limit) {
      lines.length = limit;
      let last = lines[limit - 1] ?? '';
      while (last && doc.getTextWidth(last + '…') > available) last = last.slice(0, -1);
      lines[limit - 1] = last.trimEnd() + '…';
    }
    const line = size * 1.1;
    const baseline = y + (h - lines.length * line) / 2 + size * 0.83;
    doc.text(lines, centered ? x + w / 2 : x + padding, baseline, {
      align: centered ? 'center' : 'left', lineHeightFactor: 1.1,
    });
  }

  const cell = (index: number, y: number, height: number, value: string | string[], fill: string,
    color: string, size: number, bold = false, centered = false) => {
    const x = offsets[index]!;
    const w = offsets[index + 1]! - x;
    box(x, y, w, height, fill, true);
    if (value) label(value, x, y, w, height, size, color, bold, centered);
  };

  box(MARGIN, 26, width, 28, '#16334E');
  label('Cronograma de mantenimiento', MARGIN, 26, width, 28, 17, '#FFFFFF', true);
  box(MARGIN, 54, width, 16, '#EAF1F7');
  label(`LAFAR  |  ${layout.period}  |  ${layout.computerPlan.dailyTarget} computadoras por jornada (laptops, PC y Mac)`,
    MARGIN, 54, width, 16, 9, '#354B62');

  ['ID', 'Sede', 'Actividad / Áreas y Equipos Programados', 'Modalidad'].forEach((text, index) =>
    cell(index, 75, 35, text, '#16334E', '#FFFFFF', 8.8, true, true));
  let monthBand = 0;
  for (let start = 0; start < columns.length;) {
    const month = columns[start]!.month;
    let end = start + 1;
    while (columns[end]?.month === month) end += 1;
    const x = offsets[start + 4]!;
    const w = offsets[end + 4]! - x;
    const [name, year] = month.toUpperCase().split(' ');
    const caption = w < 73 ? `${name?.slice(0, 3)}\n${year}` : month.toUpperCase();
    box(x, 75, w, 19, COLORS[monthBand % COLORS.length]!, true);
    label(caption, x, 75, w, 19, 8.4, '#FFFFFF', true, true);
    monthBand += 1;
    start = end;
  }
  columns.forEach(({ label: day }, index) => {
    const available = offsets[index + 5]! - offsets[index + 4]! - 4.7;
    const preferred = 8.3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(preferred);
    const size = Math.min(preferred, preferred * available / doc.getTextWidth(day));
    cell(index + 4, 94, 16, day, '#DCE8F1', '#234466', size, true, true);
  });

  let y = BODY_TOP;
  rows.forEach(({ code, site, activityLines, height, modality, phase, blocks }, index) => {
    const background = index % 2 ? '#F2F7FA' : '#FFFFFF';
    const color = COLORS[phase % COLORS.length]!;
    cell(0, y, height, code, background, '#24384E', 9.2, true, true);
    cell(1, y, height, site, TINTS[phase % TINTS.length]!, '#24384E', 9.2, true);
    cell(2, y, height, activityLines, background, '#192D45', ACTIVITY_FONT_SIZE);
    cell(3, y, height, modality, background, '#354B62', 8.6, false, true);
    columns.forEach((_, columnIndex) => {
      const days = blocks[firstColumn + columnIndex] ?? 0;
      cell(columnIndex + 4, y, height, days ? `${days} d` : '', days ? color : background, '#FFFFFF', 9, true, true);
    });
    y += height;
  });

  const footer = y + 5;
  box(MARGIN, footer, width, 15, '#EAF1F7');
  label(`${layout.rows.length} actividades  ·  ${layout.days} días de actividad en total  ·  d = días`,
    MARGIN, footer, width, 15, 8.6, '#234466', true);
  label('Los bloques indican días programados.',
    MARGIN, footer + 16, width, 12, 8.1, '#60758B');
  label(sheetCount ? `Anexo de fichas y bitácoras · ${sheetCount} fichas vinculadas` : 'Sin fichas vinculadas a este cronograma.',
    MARGIN, footer + 29, width, 12, 8.1, '#354B62', true);
}

export async function downloadGanttPdf({ printLayout: layout, sheets, definitions }: SchedulePrintReport): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true });
  let firstPage = true;
  for (let start = 0; start < layout.columns.length; start += 18) {
    const columns = layout.columns.slice(start, start + 18);
    const offsets = columnOffsets(doc, columns);
    for (const rows of paginateRows(doc, layout.rows, offsets[3]! - offsets[2]!)) {
      if (!firstPage) doc.addPage('letter', 'landscape');
      drawPage(doc, layout, rows, columns, offsets, start, sheets.length);
      firstPage = false;
    }
  }
  const reports = sheets.map((sheet) => {
    const fields = definitions.filter((definition) => definition.departmentId === sheet.departmentId);
    return detailSheetReport(sheet, buildExtraValueRows(sheet, fields), fields);
  });
  await appendSheetReportPages(doc, reports, { format: 'letter', unit: 'pt', append: true });
  doc.save('LAFAR_Gantt_Carta.pdf');
}
