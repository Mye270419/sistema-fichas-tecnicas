'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { SheetExportFormat } from '@/lib/export-sheets';
import type { SheetReport } from '@/lib/sheet-report';
import { downloadLafarWorkbook } from '@/lib/lafar-download';

export function SheetExportActions({ report, excelFilters, disabled = false }: {
  report: () => SheetReport | Promise<SheetReport>;
  excelFilters: NonNullable<Parameters<typeof downloadLafarWorkbook>[0]>;
  disabled?: boolean;
}) {
  const [pending, setPending] = useState<SheetExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(format: SheetExportFormat) {
    setPending(format);
    setError(null);
    try {
      if (format === 'xlsx' && await downloadLafarWorkbook(excelFilters)) return;
      const file = await report();
      if (!file.tables.some((table) => table.rows.length > 0)) {
        setError('No hay fichas que coincidan con los filtros.');
        return;
      }
      const { downloadSheetReport } = await import('@/lib/export-sheets');
      await downloadSheetReport(file, format);
    } catch {
      setError('No se pudo preparar la descarga. Vuelve a intentarlo.');
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="no-print min-w-0 space-y-2" aria-busy={pending !== null}>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button variant="secondary" className="min-h-11 px-2 sm:px-4"
          disabled={disabled || pending !== null} isLoading={pending === 'pdf'} onClick={() => download('pdf')}>
          Exportar PDF
        </Button>
        <Button variant="secondary" className="min-h-11 px-2 sm:px-4"
          disabled={disabled || pending !== null} isLoading={pending === 'xlsx'} onClick={() => download('xlsx')}>
          Exportar Excel
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
