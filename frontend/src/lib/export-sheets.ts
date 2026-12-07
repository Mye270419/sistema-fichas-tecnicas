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

  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({
    orientation: report.landscape ? 'landscape' : 'portrait',
    format: 'a4',
    compress: true,
  });

  report.tables.forEach((table, index) => {
    if (index > 0) doc.addPage('a4', 'landscape');
    const tableWidth = doc.internal.pageSize.getWidth() - 24;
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
      margin: { top: 28, right: 12, bottom: 14, left: 12 },
      styles: { overflow: 'linebreak', fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 64, 175] },
      rowPageBreak: 'avoid',
      columnStyles,
      willDrawPage: () => {
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(15);
        doc.text(index > 0 ? `${report.title} · ${table.name}` : report.title, 12, 13);
        doc.setFontSize(9);
        doc.text('Fecha y hora de Bolivia', 12, 20);
      },
      didDrawPage: () => {
        doc.setFontSize(8);
        doc.text(`Página ${doc.getNumberOfPages()}`, 12, doc.internal.pageSize.getHeight() - 6);
      },
    });
  });

  doc.save(`${report.filename}.pdf`);
}
