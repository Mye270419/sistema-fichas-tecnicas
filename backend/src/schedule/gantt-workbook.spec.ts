import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { readGanttActivities, writeGanttReport } from './gantt-workbook';
import { buildGanttPrintLayout } from './gantt-print';

const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relationships = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pack = 'http://schemas.openxmlformats.org/package/2006/relationships';
const types = 'http://schemas.openxmlformats.org/package/2006/content-types';
const fullActivity = 'Gestión Humana (Analista, Auxiliar, Selección, Bienestar, Pasante), Compras Locales, Administración, Finanzas y Soporte Técnico';

function template(plannedEnd = '2026-12-09'): Uint8Array {
  const activity = ['2.1', 'Oficina Central', fullActivity, 'Presencial', '2026-12-09', plannedEnd]
    .map((value, index) => `<c r="${'ABCDEF'[index]}6" t="inlineStr"><is><t>${value}</t></is></c>`).join('');
  const files = {
    '[Content_Types].xml': `<Types xmlns="${types}"><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>`,
    'xl/workbook.xml': `<workbook xmlns="${spreadsheet}" xmlns:r="${relationships}"><sheets><sheet name="Cronograma Gantt" sheetId="1" r:id="rId1"/><sheet name="Alcance y Repuestos" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${pack}"><Relationship Id="rId1" Type="${relationships}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${relationships}/worksheet" Target="worksheets/sheet2.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${spreadsheet}"><fonts count="1"><font/></fonts><fills count="1"><fill/></fills><cellXfs count="1"><xf/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${spreadsheet}"><sheetData><row r="6">${activity}</row></sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet xmlns="${spreadsheet}"><sheetData/></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])));
}

describe('Cronograma Excel', () => {
  it('plans eight computers per distinct scheduled day, including multiday activities', () => {
    const first = readGanttActivities(template('2026-12-10'))[0]!;
    const layout = buildGanttPrintLayout([
      first,
      { ...first, code: '2.2', plannedStart: new Date('2026-12-10'), plannedEnd: new Date('2026-12-11') },
      { ...first, code: '2.3', plannedStart: new Date('2026-12-14'), plannedEnd: new Date('2026-12-14') },
    ]);
    expect(layout).toMatchObject({
      computerPlan: { startsOn: '2026-12-09', dailyTarget: 8, scheduledDays: 4, totalTarget: 32 },
    });
  });

  it('lee las fechas planificadas y rechaza una fecha de fin anterior', () => {
    expect(readGanttActivities(template())).toEqual([
      expect.objectContaining({ code: '2.1', site: 'Oficina Central', plannedStart: new Date('2026-12-09') }),
    ]);
    expect(() => readGanttActivities(template('2026-12-08'))).toThrow('termina antes');
  });

  it('genera hojas de datos sin modificar las hojas originales y escribe el texto como texto', () => {
    const book = template();
    const before = unzipSync(book);
    const column = { label: 'Dato', width: 24 };
    const printLayout = buildGanttPrintLayout(readGanttActivities(book));
    const output = unzipSync(writeGanttReport(book, [
      { title: 'Fichas', columns: [column], rows: [['=1+1']] },
      { title: 'Bitácora', columns: [column], rows: [[new Date('2026-12-09T12:30:00Z')]] },
    ], printLayout));
    for (const path of ['xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']) {
      expect(output[path]).toEqual(before[path]);
    }
    const details = strFromU8(output['xl/worksheets/sheet3.xml']!);
    expect(details).toContain('=1+1');
    expect(details).not.toContain('<f>');
    expect(strFromU8(output['xl/workbook.xml']!)).toContain('Bitácora de fichas');
    expect(strFromU8(output['xl/workbook.xml']!)).toContain('activeTab="4"');
    expect(strFromU8(output['xl/workbook.xml']!)).toContain("'Gantt carta'!$A$1:$E$9");
    const print = strFromU8(output['xl/worksheets/sheet5.xml']!);
    expect(printLayout.rows[0]?.title).toBe(fullActivity);
    expect(print).toContain('Actividad / Áreas y Equipos Programados');
    expect(print).toContain(fullActivity);
    expect(print).toContain('paperSize="1" orientation="landscape" fitToWidth="1" fitToHeight="0"');
    expect(print).toContain('1 d');
  });
});
