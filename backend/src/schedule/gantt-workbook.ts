import { DOMParser, XMLSerializer, onWarningStopParsing, type Document, type Element } from '@xmldom/xmldom';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { posix } from 'node:path';
import type { GanttPrintLayout } from './gantt-print';

const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const CONTENT_NS = 'http://schemas.openxmlformats.org/package/2006/content-types';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const BOOK = 'xl/workbook.xml';
const RELS = 'xl/_rels/workbook.xml.rels';
const STYLES = 'xl/styles.xml';
const CONTENT = '[Content_Types].xml';
const DAY = 86_400_000;
const SHEET_NAMES = ['Fichas técnicas', 'Bitácora de fichas'];
const PRINT_SHEET = 'Gantt carta';
const DATE_TIME_BOLIVIA = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export interface GanttActivityInput {
  code: string;
  site: string;
  title: string;
  modality: string;
  plannedStart: Date;
  plannedEnd: Date;
  position: number;
}

export class GanttWorkbookError extends Error {}

type Archive = Record<string, Uint8Array>;
type ExcelValue = string | Date | { date: Date } | null;

export interface GanttExportTable {
  title: string;
  columns: { label: string; width: number }[];
  rows: ExcelValue[][];
}

function parseXml(archive: Archive, path: string): Document {
  if (!archive[path]) throw new Error('Falta un componente del libro Excel.');
  const xml = strFromU8(archive[path]);
  if (/<!DOCTYPE/i.test(xml)) throw new Error('El Excel contiene declaraciones XML no admitidas.');
  return new DOMParser({ onError: onWarningStopParsing }).parseFromString(xml, 'application/xml');
}

function elements(root: Document | Element, localName: string, namespace = SHEET_NS): Element[] {
  return Array.from(root.getElementsByTagNameNS(namespace, localName));
}

function append(parent: Element, tag: string, attributes: Record<string, string> = {}, namespace = SHEET_NS): Element {
  const element = parent.ownerDocument!.createElementNS(namespace, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  parent.appendChild(element);
  return element;
}

function openWorkbook(bytes: Uint8Array) {
  let count = 0;
  let total = 0;
  const names = new Set<string>();
  const archive = unzipSync(bytes, { filter: ({ name, originalSize }) => {
    count += 1;
    total += originalSize;
    if (count > 100 || total > 2 * 1024 * 1024) throw new Error('El Excel contiene demasiados datos para esta plantilla.');
    if (names.has(name) || name.startsWith('/') || name.split('/').some((segment) => ['..', '__proto__', 'constructor'].includes(segment))) {
      throw new Error('El Excel contiene rutas internas no admitidas.');
    }
    if (/activeX|embeddings|externalLinks|vbaProject|macrosheets/i.test(name)) {
      throw new Error('Usa un Excel sin macros, objetos incrustados ni vínculos externos.');
    }
    names.add(name);
    return true;
  } });
  const workbook = parseXml(archive, BOOK);
  const relations = parseXml(archive, RELS);
  const cyclic = elements(workbook, 'workbookPr')[0]?.getAttribute('date1904');
  const epoch = cyclic === '1' || cyclic === 'true' ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  return { archive, workbook, relations, epoch };
}

function zipSheetPath(target: string): string {
  return target.startsWith('/') ? target.slice(1) : posix.normalize(posix.join('xl', target));
}

function sheetCellText(cell: Element | undefined, shared: string[]): string {
  if (!cell) return '';
  const kind = cell.getAttribute('t');
  if (kind === 'inlineStr') return elements(cell, 't').map((node) => node.textContent ?? '').join('').trim();
  const value = elements(cell, 'v')[0]?.textContent?.trim() ?? '';
  return kind === 's' && value ? shared[Number(value)]?.trim() ?? '' : value;
}

function plannedDate(value: string, epoch: number, code: string): Date {
  if (!value) throw new Error(`Faltan fechas en la actividad ${code}.`);
  const numeric = Number(value);
  const time = Number.isFinite(numeric) ? epoch + Math.floor(numeric) * DAY : Date.parse(value);
  if (!Number.isFinite(time) || time < Date.UTC(1900, 0, 1) || time > Date.UTC(9999, 11, 31)) {
    throw new Error(`La actividad ${code} tiene una fecha de planificación inválida.`);
  }
  return new Date(Math.floor(time / DAY) * DAY);
}

export function readGanttActivities(bytes: Uint8Array): GanttActivityInput[] {
  const { archive, workbook, relations, epoch } = openWorkbook(bytes);
  const workbookType = parseXml(archive, CONTENT);
  const mainPart = elements(workbookType, 'Override', CONTENT_NS).find((entry) => entry.getAttribute('PartName') === '/xl/workbook.xml');
  if (mainPart?.getAttribute('ContentType') !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml') {
    throw new Error('Importa un archivo .xlsx de cronograma.');
  }
  const styles = parseXml(archive, STYLES);
  if (['fonts', 'fills', 'cellXfs'].some((part) => !elements(styles, part).length)) {
    throw new GanttWorkbookError('El libro no contiene los estilos necesarios para la plantilla.');
  }
  for (const path of Object.keys(archive).filter((part) => part.endsWith('.rels'))) {
    if (elements(parseXml(archive, path), 'Relationship', PACKAGE_NS).some((rel) => rel.getAttribute('TargetMode') === 'External')) {
      throw new Error('El libro contiene vínculos externos. Usa una plantilla de cronograma sin esos vínculos.');
    }
  }

  const sheets = elements(workbook, 'sheet');
  if (sheets.some((sheet) => [...SHEET_NAMES, PRINT_SHEET].some((name) => name.toLowerCase() === sheet.getAttribute('name')?.toLowerCase()))) {
    throw new Error('Importa la plantilla original del Gantt para evitar incluir hojas de fichas ya exportadas.');
  }
  const sheet = sheets.find((item) => /^cronograma gantt/i.test(item.getAttribute('name') ?? ''));
  const sheetRef = sheet?.getAttributeNS(REL_NS, 'id');
  const target = elements(relations, 'Relationship', PACKAGE_NS)
    .find((relation) => relation.getAttribute('Id') === sheetRef && relation.getAttribute('Type') === `${REL_NS}/worksheet`)
    ?.getAttribute('Target');
  if (!target) throw new Error('No se encontró la hoja Cronograma Gantt dentro del libro.');

  const shared = archive['xl/sharedStrings.xml']
    ? elements(parseXml(archive, 'xl/sharedStrings.xml'), 'si')
      .map((item) => elements(item, 't').map((node) => node.textContent ?? '').join(''))
    : [];
  const original = parseXml(archive, zipSheetPath(target));
  const codes = new Set<string>();
  const rows: GanttActivityInput[] = [];

  for (const row of elements(original, 'row')) {
    const cells = new Map(elements(row, 'c').map((cell) => [cell.getAttribute('r')?.replace(/[0-9]+$/, ''), cell]));
    const [code = '', site = '', title = '', modality = '', from = '', to = ''] =
      ['A', 'B', 'C', 'D', 'E', 'F'].map((column) => sheetCellText(cells.get(column), shared));
    if (!/^\d+(?:\.\d+)+$/.test(code)) {
      if (site && title && /^\d{4,}(?:\.\d+)?$/.test(from) && /^\d{4,}(?:\.\d+)?$/.test(to)) {
        throw new Error(`Revisa el ID de la fila ${row.getAttribute('r')} del Gantt.`);
      }
      continue;
    }
    if (codes.has(code)) throw new Error(`El ID ${code} está repetido en el Gantt.`);
    if (!site || !title || !modality) throw new Error(`Faltan datos de sede, actividad o modalidad para ${code}.`);
    if (code.length > 30 || site.length > 200 || title.length > 4000 || modality.length > 120) {
      throw new Error(`La actividad ${code} supera el tamaño permitido de texto.`);
    }
    const plannedStart = plannedDate(from, epoch, code);
    const plannedEnd = plannedDate(to, epoch, code);
    if (plannedEnd < plannedStart) throw new Error(`La actividad ${code} termina antes de su fecha de inicio.`);
    codes.add(code);
    rows.push({ code, site, title, modality, plannedStart, plannedEnd, position: rows.length });
  }
  if (rows.length === 0) throw new Error('El Gantt no tiene actividades válidas en las columnas A a F.');
  return rows;
}

function appendStyle(styles: Document) {
  const root = styles.documentElement!;
  let formats = elements(styles, 'numFmts')[0];
  if (!formats) {
    formats = styles.createElementNS(SHEET_NS, 'numFmts');
    root.insertBefore(formats, root.firstChild);
  }
  const fonts = elements(styles, 'fonts')[0]!;
  const fills = elements(styles, 'fills')[0]!;
  const cellXfs = elements(styles, 'cellXfs')[0]!;

  const fontId = String(elements(fonts, 'font').length);
  const font = append(fonts, 'font');
  append(font, 'b');
  append(font, 'sz', { val: '11' });
  append(font, 'color', { rgb: 'FFFFFFFF' });
  fonts.setAttribute('count', String(Number(fontId) + 1));

  const fillId = String(elements(fills, 'fill').length);
  const pattern = append(append(fills, 'fill'), 'patternFill', { patternType: 'solid' });
  append(pattern, 'fgColor', { rgb: 'FF233D63' });
  append(pattern, 'bgColor', { indexed: '64' });
  fills.setAttribute('count', String(Number(fillId) + 1));

  const formatId = Math.max(163, ...elements(formats, 'numFmt').map((item) => Number(item.getAttribute('numFmtId'))));
  append(formats, 'numFmt', { numFmtId: String(formatId + 1), formatCode: 'dd/mm/yyyy' });
  append(formats, 'numFmt', { numFmtId: String(formatId + 2), formatCode: 'dd/mm/yyyy hh:mm:ss' });
  formats.setAttribute('count', String(elements(formats, 'numFmt').length));

  function addCellStyle(numFmtId: string, header = false): string {
    const index = String(elements(cellXfs, 'xf').length);
    const xf = append(cellXfs, 'xf', {
      numFmtId, xfId: '0', fontId: header ? fontId : '0', fillId: header ? fillId : '0', borderId: '0',
      applyFont: header ? '1' : '0', applyFill: header ? '1' : '0', applyAlignment: '1', applyNumberFormat: '1',
    });
    append(xf, 'alignment', { vertical: 'center', wrapText: '1' });
    cellXfs.setAttribute('count', String(Number(index) + 1));
    return index;
  }

  return {
    header: addCellStyle('0', true), body: addCellStyle('0'),
    date: addCellStyle(String(formatId + 1)), dateTime: addCellStyle(String(formatId + 2)),
  };
}

function excelLetters(index: number): string {
  let result = '';
  while (index > 0) {
    index -= 1;
    result = String.fromCharCode(65 + index % 26) + result;
    index = Math.floor(index / 26);
  }
  return result;
}

function localTime(time: Date): number {
  const fields = Object.fromEntries(DATE_TIME_BOLIVIA.formatToParts(time).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(fields.year!, fields.month! - 1, fields.day!, fields.hour!, fields.minute!, fields.second!);
}

function legalExcelText(value: string): string {
  return value.slice(0, 32767).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, '');
}

function writeWorksheet(table: GanttExportTable, style: ReturnType<typeof appendStyle>, epoch: number): Document {
  const doc = new DOMParser().parseFromString(`<worksheet xmlns="${SHEET_NS}"/>`, 'application/xml');
  const sheet = doc.documentElement!;
  const max = excelLetters(table.columns.length);
  const last = Math.max(4, table.rows.length + 3);
  append(sheet, 'dimension', { ref: `A1:${max}${last}` });
  const view = append(append(sheet, 'sheetViews'), 'sheetView', { workbookViewId: '0' });
  append(view, 'pane', { xSplit: '2', ySplit: '3', topLeftCell: 'C4', activePane: 'bottomRight', state: 'frozen' });
  append(view, 'selection', { pane: 'bottomRight', activeCell: 'C4', sqref: 'C4' });
  append(sheet, 'sheetFormatPr', { defaultRowHeight: '16' });
  const cols = append(sheet, 'cols');
  table.columns.forEach(({ width }, index) => {
    const num = String(index + 1);
    append(cols, 'col', { min: num, max: num, width: String(width), customWidth: '1' });
  });

  const data = append(sheet, 'sheetData');
  const rows: ExcelValue[][] = [
    [table.title], ['Fechas y horas de ejecución en Bolivia'], table.columns.map(({ label }) => label), ...table.rows,
  ];
  rows.forEach((values, rowIndex) => {
    const row = append(data, 'row', { r: String(rowIndex + 1), ...(rowIndex < 3 ? { ht: '25', customHeight: '1' } : {}) });
    values.forEach((value, colIndex) => {
      if (value == null) return;
      const r = `${excelLetters(colIndex + 1)}${rowIndex + 1}`;
      if (typeof value === 'string') {
        const cell = append(row, 'c', { r, s: rowIndex === 0 || rowIndex === 2 ? style.header : style.body, t: 'inlineStr' });
        const text = append(append(cell, 'is'), 't');
        text.setAttributeNS(XML_NS, 'xml:space', 'preserve');
        text.textContent = legalExcelText(value);
      } else {
        const time = value instanceof Date;
        const cell = append(row, 'c', { r, s: time ? style.dateTime : style.date, t: 'n' });
        append(cell, 'v').textContent = String(((time ? localTime(value) : value.date.getTime()) - epoch) / DAY);
      }
    });
  });
  append(sheet, 'autoFilter', { ref: `A3:${max}${last}` });
  const merged = append(sheet, 'mergeCells', { count: '2' });
  append(merged, 'mergeCell', { ref: 'A1:D1' });
  append(merged, 'mergeCell', { ref: 'A2:F2' });
  return doc;
}

function printStyles(document: Document) {
  const fonts = elements(document, 'fonts')[0]!;
  const fills = elements(document, 'fills')[0]!;
  const cellXfs = elements(document, 'cellXfs')[0]!;
  let borders = elements(document, 'borders')[0];
  if (!borders) {
    borders = document.createElementNS(SHEET_NS, 'borders');
    const baseStyle = elements(document, 'cellStyleXfs')[0] ?? cellXfs;
    document.documentElement!.insertBefore(borders, baseStyle);
    append(borders, 'border');
  }
  const gridBorder = String(elements(borders, 'border').length);
  const grid = append(borders, 'border');
  for (const edge of ['left', 'right', 'top', 'bottom']) {
    append(append(grid, edge, { style: 'thin' }), 'color', { rgb: 'FFD5DEE8' });
  }
  append(grid, 'diagonal');
  borders.setAttribute('count', String(elements(borders, 'border').length));

  const cache = new Map<string, string>();
  const fontCache = new Map<string, string>();
  const fillCache = new Map<string, string>();
  return (background: string, color: string, size: number, bold: boolean, centered: boolean, bordered = true) => {
    const fontKey = `${color}/${size}/${bold}`;
    const styleKey = `${background}/${fontKey}/${centered}/${bordered}`;
    const existing = cache.get(styleKey);
    if (existing) return existing;
    let fontId = fontCache.get(fontKey);
    if (!fontId) {
      fontId = String(elements(fonts, 'font').length);
      const font = append(fonts, 'font');
      if (bold) append(font, 'b');
      append(font, 'sz', { val: String(size) });
      append(font, 'name', { val: 'Arial' });
      append(font, 'color', { rgb: `FF${color}` });
      fonts.setAttribute('count', String(elements(fonts, 'font').length));
      fontCache.set(fontKey, fontId);
    }
    let fillId = fillCache.get(background);
    if (!fillId) {
      fillId = String(elements(fills, 'fill').length);
      const pattern = append(append(fills, 'fill'), 'patternFill', { patternType: 'solid' });
      append(pattern, 'fgColor', { rgb: `FF${background}` });
      append(pattern, 'bgColor', { indexed: '64' });
      fills.setAttribute('count', String(elements(fills, 'fill').length));
      fillCache.set(background, fillId);
    }
    const index = String(elements(cellXfs, 'xf').length);
    const xf = append(cellXfs, 'xf', {
      numFmtId: '0', xfId: '0', fontId, fillId, borderId: bordered ? gridBorder : '0',
      applyFont: '1', applyFill: '1', applyBorder: '1', applyAlignment: '1',
    });
    append(xf, 'alignment', {
      horizontal: centered ? 'center' : 'left', vertical: 'center', wrapText: '1', ...(centered ? {} : { indent: '1' }),
    });
    cellXfs.setAttribute('count', String(elements(cellXfs, 'xf').length));
    cache.set(styleKey, index);
    return index;
  };
}

function writeLetterWorksheet(layout: GanttPrintLayout, styles: Document) {
  const doc = new DOMParser().parseFromString(`<worksheet xmlns="${SHEET_NS}"/>`, 'application/xml');
  const sheet = doc.documentElement!;
  const lastColumn = excelLetters(4 + layout.columns.length);
  const lastRow = layout.rows.length + 8;
  const range = `A1:${lastColumn}${lastRow}`;
  append(append(sheet, 'sheetPr'), 'pageSetUpPr', { fitToPage: '1' });
  append(sheet, 'dimension', { ref: range });
  const view = append(append(sheet, 'sheetViews'), 'sheetView', {
    workbookViewId: '0', showGridLines: '0', tabSelected: '1',
  });
  append(view, 'pane', { xSplit: '4', ySplit: '5', topLeftCell: 'E6', activePane: 'bottomRight', state: 'frozen' });
  append(view, 'selection', { pane: 'bottomRight', activeCell: 'E6', sqref: 'E6' });
  append(sheet, 'sheetFormatPr', { defaultRowHeight: '28' });
  const cols = append(sheet, 'cols');
  [6, 21.5, 52, 10.5, ...layout.columns.map(({ width }) => width)].forEach((width, index) => {
    const n = String(index + 1);
    append(cols, 'col', { min: n, max: n, width: String(width), customWidth: '1' });
  });

  const format = printStyles(styles);
  const dark = '16334E';
  const light = 'EAF1F7';
  const phaseColors = ['235A82', '10766C', '604875'];
  const phaseFills = ['D3E2EF', 'DAF0EB', 'EBE3F0'];
  const merges = [`A1:${lastColumn}1`, `A2:${lastColumn}2`, 'A4:A5', 'B4:B5', 'C4:C5', 'D4:D5'];
  const data = append(sheet, 'sheetData');

  const addRow = (number: number, height: number, cells: { text?: string; style: string }[]) => {
    const row = append(data, 'row', { r: String(number), ht: String(height), customHeight: '1' });
    cells.forEach(({ text, style }, index) => {
      const cell = append(row, 'c', { r: `${excelLetters(index + 1)}${number}`, s: style });
      if (!text) return;
      cell.setAttribute('t', 'inlineStr');
      const node = append(append(cell, 'is'), 't');
      node.setAttributeNS(XML_NS, 'xml:space', 'preserve');
      node.textContent = legalExcelText(text);
    });
  };
  const band = (text: string, style: string) =>
    Array.from({ length: 4 + layout.columns.length }, (_, index) => ({ text: index === 0 ? text : '', style }));
  addRow(1, 32, band('Cronograma de mantenimiento', format(dark, 'FFFFFF', 20, true, false, false)));
  addRow(2, 20, band(`LAFAR   |   ${layout.period}   |   ${layout.computerPlan.dailyTarget} computadoras por jornada (laptops, PC y Mac)`,
    format(light, '354B62', 10, false, false, false)));
  addRow(3, 6, []);

  const headers = ['ID', 'Sede', 'Actividad / Áreas y Equipos Programados', 'Modalidad'];
  const headerStyle = format(dark, 'FFFFFF', 9.3, true, true);
  let bandNumber = -1;
  const months = layout.columns.map(({ month }, index, all) => {
    const first = index === 0 || month !== all[index - 1]?.month;
    if (first) {
      bandNumber += 1;
      let end = index;
      while (all[end + 1]?.month === month) end += 1;
      if (end > index) merges.push(`${excelLetters(index + 5)}4:${excelLetters(end + 5)}4`);
    }
    return { text: first ? month.toUpperCase() : '', style: format(phaseColors[bandNumber % 3]!, 'FFFFFF', 9.3, true, true) };
  });
  addRow(4, 19, [...headers.map((text) => ({ text, style: headerStyle })), ...months]);
  addRow(5, 20, [
    ...headers.map(() => ({ style: headerStyle })),
    ...layout.columns.map(({ label }) => ({ text: label, style: format('DCE8F1', '234466', 10.1, true, true) })),
  ]);

  layout.rows.forEach(({ code, site, title, modality, phase, blocks }, index) => {
    const background = index % 2 ? 'F2F7FA' : 'FFFFFF';
    // Allow for word wrapping, the indent and wider characters in the activity font.
    const lines = title.split(/\r?\n/).reduce((count, line) => {
      const wrapped = line.match(/.{1,40}(?:\s|$)|\S{40}|\S+/gu);
      return count + Math.max(1, wrapped?.length ?? 0);
    }, 0);
    addRow(index + 6, Math.min(409, Math.max(28, lines * 15 + 4)), [
      { text: code, style: format(background, '24384E', 10.9, true, true) },
      { text: site, style: format(phaseFills[phase]!, '24384E', 10.9, true, false) },
      { text: title, style: format(background, '192D45', 11.5, false, false) },
      { text: modality, style: format(background, '354B62', 10.3, false, true) },
      ...blocks.map((days) => ({
        text: days ? `${days} d` : '',
        style: format(days ? phaseColors[phase]! : background, 'FFFFFF', 10.2, true, true),
      })),
    ]);
  });

  addRow(lastRow - 2, 6, []);
  addRow(lastRow - 1, 20, band(
    `${layout.rows.length} actividades  ·  ${layout.days} días de actividad en total  ·  d = días`,
    format(light, '234466', 10.1, true, false, false),
  ));
  addRow(lastRow, 16, band(
    'Los bloques indican días programados.',
    format('FFFFFF', '60758B', 9.5, false, false, false),
  ));
  merges.push(`A${lastRow - 1}:${lastColumn}${lastRow - 1}`, `A${lastRow}:${lastColumn}${lastRow}`);
  const merged = append(sheet, 'mergeCells', { count: String(merges.length) });
  merges.forEach((ref) => append(merged, 'mergeCell', { ref }));
  append(sheet, 'printOptions', { horizontalCentered: '1' });
  append(sheet, 'pageMargins', { left: '0.34', right: '0.34', top: '0.37', bottom: '0.37', header: '0', footer: '0' });
  append(sheet, 'pageSetup', {
    paperSize: '1', orientation: 'landscape', fitToWidth: '1', fitToHeight: '0',
  });
  return { document: doc, area: `$A$1:$${lastColumn}$${lastRow}` };
}

export function writeGanttReport(
  bytes: Uint8Array,
  tables: [GanttExportTable, GanttExportTable],
  printLayout?: GanttPrintLayout,
): Uint8Array {
  const { archive, workbook, relations, epoch } = openWorkbook(bytes);
  const styles = parseXml(archive, STYLES);
  const content = parseXml(archive, CONTENT);
  const style = appendStyle(styles);
  const sheetList = elements(workbook, 'sheets')[0]!;
  const ids = new Set(elements(relations, 'Relationship', PACKAGE_NS).map((relation) => relation.getAttribute('Id')));
  let sheetId = Math.max(0, ...elements(workbook, 'sheet').map((sheet) => Number(sheet.getAttribute('sheetId'))));
  const serializer = new XMLSerializer();
  const save = (path: string, document: Document) => { archive[path] = strToU8(serializer.serializeToString(document)); };

  function addSheet(name: string, document: Document): void {
    do { sheetId += 1; } while (archive[`xl/worksheets/sheet${sheetId}.xml`]);
    let relationId = `rIdLafar${sheetId}`;
    while (ids.has(relationId)) relationId += 'x';
    ids.add(relationId);
    const path = `worksheets/sheet${sheetId}.xml`;
    append(sheetList, 'sheet', { name, sheetId: String(sheetId) })
      .setAttributeNS(REL_NS, 'r:id', relationId);
    append(relations.documentElement!, 'Relationship', { Id: relationId, Type: `${REL_NS}/worksheet`, Target: path }, PACKAGE_NS);
    append(content.documentElement!, 'Override', {
      PartName: `/xl/${path}`, ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml',
    }, CONTENT_NS);
    save(`xl/${path}`, document);
  }

  tables.forEach((table, index) => addSheet(SHEET_NAMES[index]!, writeWorksheet(table, style, epoch)));
  if (printLayout) {
    const { document, area } = writeLetterWorksheet(printLayout, styles);
    const localSheetId = String(elements(workbook, 'sheet').length);
    addSheet(PRINT_SHEET, document);
  let bookViews = elements(workbook, 'bookViews')[0];
  if (!bookViews) {
    bookViews = workbook.createElementNS(SHEET_NS, 'bookViews');
    workbook.documentElement!.insertBefore(bookViews, sheetList);
  }
  const views = elements(bookViews, 'workbookView');
  if (!views.length) views.push(append(bookViews, 'workbookView'));
  views.forEach((view) => view.setAttribute('activeTab', localSheetId));
    let definedNames = elements(workbook, 'definedNames')[0];
    if (!definedNames) {
      definedNames = workbook.createElementNS(SHEET_NS, 'definedNames');
      workbook.documentElement!.insertBefore(definedNames, elements(workbook, 'calcPr')[0] ?? null);
    }
    append(definedNames, 'definedName', { name: '_xlnm.Print_Area', localSheetId }).textContent =
      `'${PRINT_SHEET}'!${area}`;
    append(definedNames, 'definedName', { name: '_xlnm.Print_Titles', localSheetId }).textContent =
      `'${PRINT_SHEET}'!$1:$5`;
  }

  save(BOOK, workbook);
  save(RELS, relations);
  save(STYLES, styles);
  save(CONTENT, content);
  return zipSync(archive);
}
