'use client';

import { type ReactNode, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { PaginatedResponse, TechnicalSheet } from '@/lib/types';
import { deleteTechnicalSheet, fetchDepartments, fetchTechnicalSheetExport, fetchTechnicalSheets } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { DEFAULT_PAGE_SIZE, SEARCH_DEBOUNCE_MS } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { SheetFilters, SheetFiltersState, EMPTY_SHEET_FILTERS } from '@/components/sheets/sheet-filters';
import { SheetExportActions } from '@/components/sheets/sheet-export-actions';
import { formatDateTime } from '@/lib/format';
import { listSheetReport } from '@/lib/sheet-report';
import { toErrorMessage } from '@/lib/errors';

interface SheetItemProps {
  sheet: TechnicalSheet;
  deleteAction: ReactNode;
}

function SheetCard({ sheet, deleteAction }: SheetItemProps) {
  return (
    <li className="min-w-0 rounded-lg border border-slate-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/sheets/${sheet.id}`} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">
          {sheet.code}
        </Link>
        <StatusBadge status={sheet.status} maintenance={!!sheet.maintenance} />
      </div>
      <p className="mb-3 font-medium text-slate-900 [overflow-wrap:anywhere]">{sheet.title}</p>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="min-w-0"><dt className="text-slate-500">Departamento</dt>
          <dd className="[overflow-wrap:anywhere]">{sheet.department.name}</dd></div>
        <div className="min-w-0"><dt className="text-slate-500">Solicitante</dt>
          <dd className="[overflow-wrap:anywhere]">{sheet.assignedTo}</dd></div>
        <div className="min-w-0"><dt className="text-slate-500">Ubicación</dt>
          <dd className="[overflow-wrap:anywhere]">{sheet.location}</dd></div>
        <div className="min-w-0"><dt className="text-slate-500">Registro</dt>
          <dd><time dateTime={sheet.createdAt}>{formatDateTime(sheet.createdAt)}</time></dd></div>
      </dl>
      <div className="mt-3 flex justify-end border-t border-slate-100 pt-1">
        {deleteAction}
      </div>
    </li>
  );
}

function SheetRow({ sheet, deleteAction }: SheetItemProps) {
  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50/70">
      <td className="px-4 py-3 text-sm font-semibold text-slate-700">{sheet.code}</td>
      <td className="max-w-xs truncate px-4 py-3 text-sm text-slate-700">{sheet.title}</td>
      <td className="px-4 py-3 text-sm text-slate-600">
        {sheet.department.code} - {sheet.department.name}
      </td>
      <td className="px-4 py-3 text-sm text-slate-600">{sheet.assignedTo}</td>
      <td className="px-4 py-3 text-sm text-slate-600">{sheet.location}</td>
      <td className="px-4 py-3 text-sm">
        <StatusBadge status={sheet.status} maintenance={!!sheet.maintenance} />
      </td>
      <td className="px-4 py-3 text-sm text-slate-600">
        <time dateTime={sheet.createdAt}>{formatDateTime(sheet.createdAt)}</time>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-2">
          <Link
            href={`/sheets/${sheet.id}`}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Ver
          </Link>
          {deleteAction}
        </div>
      </td>
    </tr>
  );
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Anterior
      </Button>
      <span className="order-first w-full text-center text-sm text-slate-500 sm:order-none sm:w-auto">
        Página {page} de {totalPages}
      </span>
      <Button
        variant="secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
      </Button>
    </div>
  );
}

function TechnicalSheetsContent() {
  const scheduleActivityId = useSearchParams().get('actividad') || undefined;
  const [filters, setFilters] = useState<SheetFiltersState>(EMPTY_SHEET_FILTERS);
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);

  const debouncedSearch = useDebouncedValue(filters.search, SEARCH_DEBOUNCE_MS);
  const query = {
    departmentId: filters.departmentId || undefined,
    status: filters.status || undefined,
    search: debouncedSearch.trim() || undefined,
    scheduleActivityId,
  };

  const departmentsState = useResource(() => fetchDepartments(), []);

  const sheetsState = useResource<PaginatedResponse<TechnicalSheet>>(
    () =>
      fetchTechnicalSheets({
        ...query,
        page,
        limit: DEFAULT_PAGE_SIZE,
      }),
    [filters.departmentId, filters.status, debouncedSearch, scheduleActivityId, page],
  );

  useEffect(() => {
    setPage(1);
  }, [filters.departmentId, filters.status, debouncedSearch, scheduleActivityId]);

  function handleFiltersChange(nextFilters: SheetFiltersState): void {
    setFilters(nextFilters);
  }

  const sheets = sheetsState.data?.items ?? [];
  const meta = sheetsState.data?.meta;

  useEffect(() => {
    if (!sheetsState.isLoading && !sheetsState.error && meta?.page === page && page > meta.totalPages) {
      setPage(meta.totalPages);
    }
  }, [meta, page, sheetsState.error, sheetsState.isLoading]);

  async function handleDelete(sheet: TechnicalSheet): Promise<void> {
    if (deletingId || !window.confirm(`¿Eliminar la ficha ${sheet.code}? Se retirará del listado y se conservará su bitácora.`)) return;

    setNotice(null);
    setDeletingId(sheet.id);
    try {
      await deleteTechnicalSheet(sheet.id);
      setNotice({ message: `Se eliminó la ficha ${sheet.code}.`, error: false });
      sheetsState.reload();
    } catch (error) {
      setNotice({ message: toErrorMessage(error), error: true });
    } finally {
      setDeletingId(null);
    }
  }

  function deleteAction(sheet: TechnicalSheet) {
    return (
      <button
        type="button"
        className="min-h-11 rounded-md px-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-700 disabled:opacity-50"
        aria-label={`Eliminar ficha ${sheet.code}`}
        disabled={deletingId !== null}
        onClick={() => void handleDelete(sheet)}
      >
        {deletingId === sheet.id ? 'Eliminando…' : 'Eliminar'}
      </button>
    );
  }

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fichas técnicas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Recepciones y mantenimientos por departamento.
          </p>
        </div>
        <Link href={scheduleActivityId ? `/sheets/new?actividad=${encodeURIComponent(scheduleActivityId)}` : '/sheets/new'} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 sm:w-auto">
          Nueva ficha técnica
        </Link>
      </header>

      {scheduleActivityId && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm">
          <span>{sheets[0]?.scheduleActivity ? `Actividad ${sheets[0].scheduleActivity.code} · ${sheets[0].scheduleActivity.site}` : 'Fichas de la actividad seleccionada'}</span>
          <Link href="/sheets" className="py-2 font-medium text-brand-700 underline">Ver todas las fichas</Link>
        </div>
      )}

      <Card
        title="Filtros"
        description="Busca por equipo, solicitante, ubicación, serie o código de inventario."
      >
        <SheetFilters
          departments={departmentsState.data ?? []}
          value={filters}
          onChange={handleFiltersChange}
        />
      </Card>

      <Card title="Resultados" description={meta ? `${meta.total} ficha(s) encontrada(s).` : undefined}>
        {notice && (
          <p role={notice.error ? 'alert' : 'status'} className={`mb-4 rounded-lg px-3 py-2 text-sm ${notice.error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
            {notice.message}
          </p>
        )}
        <div className="mb-4">
          <SheetExportActions
            excelFilters={query}
            disabled={!meta?.total || sheetsState.isLoading || !!sheetsState.error || filters.search.trim() !== debouncedSearch.trim()}
            report={async () => listSheetReport(await fetchTechnicalSheetExport(query))}
          />
          <p className="no-print mt-2 text-xs text-slate-500">La descarga incluye todos los resultados de los filtros.</p>
        </div>
        {sheetsState.isLoading && <LoadingState message="Cargando fichas técnicas..." />}

        {sheetsState.error && (
          <ErrorState message={sheetsState.error} onRetry={sheetsState.reload} />
        )}

        {!sheetsState.isLoading && !sheetsState.error && sheets.length === 0 && (
          <EmptyState
            title="No se encontraron fichas técnicas"
            description="Ajuste los filtros o registre una nueva ficha técnica."
            action={
              <Link href="/sheets/new">
                <Button variant="secondary">Crear ficha técnica</Button>
              </Link>
            }
          />
        )}

        {!sheetsState.isLoading && !sheetsState.error && sheets.length > 0 && (
          <>
            <ul className="space-y-3 lg:hidden">
              {sheets.map((sheet) => <SheetCard key={sheet.id} sheet={sheet} deleteAction={deleteAction(sheet)} />)}
            </ul>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Equipo</th>
                    <th className="px-4 py-3">Departamento</th>
                    <th className="px-4 py-3">Solicitante</th>
                    <th className="px-4 py-3">Ubicación</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Registro</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {sheets.map((sheet) => (
                    <SheetRow key={sheet.id} sheet={sheet} deleteAction={deleteAction(sheet)} />
                  ))}
                </tbody>
              </table>
            </div>
            {meta && (
              <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
            )}
          </>
        )}
      </Card>
    </div>
  );
}

export default function TechnicalSheetsPage() {
  return <Suspense fallback={<LoadingState message="Cargando fichas técnicas..." />}><TechnicalSheetsContent /></Suspense>;
}
