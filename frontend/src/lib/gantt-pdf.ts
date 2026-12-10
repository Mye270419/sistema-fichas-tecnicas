import type { jsPDF } from 'jspdf';
import type { GanttPrintLayout, SchedulePrintReport } from './types';
import { appendSheetReportPages } from './export-sheets';
import { buildExtraValueRows, detailSheetReport } from './sheet-report';

const MARGIN = 26;
const ROW_HEIGHT = 22.5;
const COLORS = ['#235A82', '#10766C', '#604875'];
const TINTS = ['#D3E2EF', '#DAF0EB', '#EBE3F0'];

function drawPage(
  doc: jsPDF,
  layout: GanttPrintLayout,
  rows: GanttPrintLayout['rows'],
  columns: GanttPrintLayout['columns'],
  firstColumn: number,
  sheetCount: number,
) {
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
  const weights = [6, 21.5, 44, 10.5, ...columns.map((column) => column.width)];
  const totalWeight = weights.reduce((sum, value) => sum + value, 0);
  const offsets = [MARGIN];
  for (const weight of weights) offsets.push(offsets[offsets.length - 1]! + width * weight / totalWeight);

  function box(x: number, y: number, w: number, h: number, fill: string, grid = false) {
    doc.setFillColor(fill);
    doc.setDrawColor('#D5DEE8');
    doc.setLineWidth(0.35);
    doc.rect(x, y, w, h, grid ? 'FD' : 'F');
  }

  function label(
    value: string, x: number, y: number, w: number, h: number,
    size: number, color: string, bold = false, centered = false, limit = 2,
  ) {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
    const padding = centered ? 2 : 6;
    const available = w - padding * 2;
    const lines: string[] = doc.splitTextToSize(value, available);
    if (lines.length > limit) {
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

  const cell = (index: number, y: number, height: number, value: string, fill: string,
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

  ['ID', 'Sede', 'Actividad resumida', 'Modalidad'].forEach((text, index) =>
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

  rows.forEach(({ code, site, title, modality, phase, blocks }, index) => {
    const y = 110 + ROW_HEIGHT * index;
    const background = index % 2 ? '#F2F7FA' : '#FFFFFF';
    const color = COLORS[phase % COLORS.length]!;
    cell(0, y, ROW_HEIGHT, code, background, '#24384E', 9.2, true, true);
    cell(1, y, ROW_HEIGHT, site, TINTS[phase % TINTS.length]!, '#24384E', 9.2, true);
    cell(2, y, ROW_HEIGHT, title, background, '#192D45', 9.2);
    cell(3, y, ROW_HEIGHT, modality, background, '#354B62', 8.6, false, true);
    columns.forEach((_, columnIndex) => {
      const days = blocks[firstColumn + columnIndex] ?? 0;
      cell(columnIndex + 4, y, ROW_HEIGHT, days ? `${days} d` : '', days ? color : background, '#FFFFFF', 9, true, true);
    });
  });

  const footer = 115 + ROW_HEIGHT * rows.length;
  box(MARGIN, footer, width, 15, '#EAF1F7');
  label(`${layout.rows.length} actividades  ·  ${layout.days} días de actividad en total  ·  d = días`,
    MARGIN, footer, width, 15, 8.6, '#234466', true);
  label('Los bloques indican días programados. El alcance completo se consulta en el cronograma original.',
    MARGIN, footer + 16, width, 12, 8.1, '#60758B');
  label(sheetCount ? `Anexo de fichas y bitácoras · ${sheetCount} fichas vinculadas` : 'Sin fichas vinculadas a este cronograma.',
    MARGIN, footer + 29, width, 12, 8.1, '#354B62', true);
}

export async function downloadGanttPdf({ printLayout: layout, sheets, definitions }: SchedulePrintReport): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true });
  for (let start = 0; start < layout.columns.length; start += 18) {
    const columns = layout.columns.slice(start, start + 18);
    for (let row = 0; row < layout.rows.length; row += 20) {
      if (start > 0 || row > 0) doc.addPage('letter', 'landscape');
      drawPage(doc, layout, layout.rows.slice(row, row + 20), columns, start, sheets.length);
    }
  }
  const reports = sheets.map((sheet) => {
    const fields = definitions.filter((definition) => definition.departmentId === sheet.departmentId);
    return detailSheetReport(sheet, buildExtraValueRows(sheet, fields), fields);
  });
  await appendSheetReportPages(doc, reports, { format: 'letter', unit: 'pt', append: true });
  doc.save('LAFAR_Gantt_Carta.pdf');
}
