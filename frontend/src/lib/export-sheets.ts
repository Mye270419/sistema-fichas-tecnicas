import type { jsPDF as PdfDocument } from 'jspdf';
import type { SheetReport } from './sheet-report';
import { excelDateTime, formatDateTime } from './format';

export type SheetExportFormat = 'pdf' | 'xlsx';

export async function downloadSheetReport(report: SheetReport, format: SheetExportFormat): Promise<void> {
  if (format === 'xlsx') {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    await writeExcelFile(report.tables.map((table) => ({
      sheet: table.name,
      columns: table.columns.map(({ excelWidth }) => ({ width: excelWidth })),
      data: [
        table.columns.map(({ label }) => ({
          value: label, type: String, fontWeight: 'bold', backgroundColor: '#e2e8f0',
        })),
        ...table.rows.map((row) => row.map((value) => value instanceof Date
          ? { value: excelDateTime(value), type: Number, format: 'dd/mm/yyyy hh:mm:ss' }
          : { value, type: String, wrap: true })),
      ],
    }))).toFile(`${report.filename}.xlsx`);
    return;
  }

  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: report.landscape ? 'landscape' : 'portrait',
    format: 'a4',
    compress: true,
  });
  await appendSheetReportPages(doc, [report]);
  doc.save(`${report.filename}.pdf`);
}

export async function appendSheetReportPages(doc: PdfDocument, reports: SheetReport[], {
  format = 'a4',
  unit = 'mm',
  append = false,
}: { format?: 'a4' | 'letter'; unit?: 'mm' | 'pt'; append?: boolean } = {}): Promise<void> {
  if (!reports.length) return;
  const { autoTable } = await import('jspdf-autotable');
  const scale = unit === 'pt' ? 72 / 25.4 : 1;
  const horizontal = 12 * scale;

  reports.forEach((report, reportIndex) => {
    report.tables.forEach((table, index) => {
      if (index > 0 || reportIndex > 0 || append) {
        doc.addPage(format, index > 0 || report.landscape ? 'landscape' : 'portrait');
      }
      const tableWidth = doc.internal.pageSize.getWidth() - horizontal * 2;
      const totalWidth = table.columns.reduce((total, column) => total + column.excelWidth, 0);
      const columnStyles = Object.fromEntries(
        table.columns.map(({ excelWidth }, column) => [
          column,
          { cellWidth: tableWidth * excelWidth / totalWidth },
        ]),
      );
      autoTable(doc, {
        head: [table.columns.map(({ label }) => label)],
        body: table.rows.map((row) => row.map((value) => value instanceof Date ? formatDateTime(value) : value)),
        margin: { top: 28 * scale, right: horizontal, bottom: 14 * scale, left: horizontal },
        styles: { overflow: 'linebreak', fontSize: 8.5, cellPadding: 2.5 * scale },
        headStyles: { fillColor: [30, 64, 175] },
        rowPageBreak: 'avoid',
        columnStyles,
        willDrawPage: () => {
          doc.setTextColor(15, 23, 42);
          doc.setFontSize(15);
          doc.text(index > 0 ? `${report.title} · ${table.name}` : report.title, horizontal, 13 * scale);
          doc.setFontSize(9);
          doc.text('Fecha y hora de Bolivia', horizontal, 20 * scale);
        },
        didDrawPage: () => {
          doc.setFontSize(8);
          doc.text(`Página ${doc.getNumberOfPages()}`, horizontal, doc.internal.pageSize.getHeight() - 6 * scale);
        },
      });
    });
  });
}
