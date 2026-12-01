'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PaginatedResponse, TechnicalSheet } from '@/lib/types';
import { deleteTechnicalSheet, fetchDepartments, fetchTechnicalSheets } from '@/lib/api-client';
import { toErrorMessage } from '@/lib/errors';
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

function SheetRow({
  sheet,
  onDelete,
}: {
  sheet: TechnicalSheet;
  onDelete: (sheet: TechnicalSheet) => void;
}) {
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
        <StatusBadge status={sheet.status} />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/sheets/${sheet.id}`}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Ver
          </Link>
          <Link
            href={`/sheets/${sheet.id}/edit`}
            className="text-xs font-medium text-slate-600 hover:underline"
          >
            Editar
          </Link>
          <button
            type="button"
            onClick={() => onDelete(sheet)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Eliminar
          </button>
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
    <div className="mt-4 flex items-center justify-between">
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Anterior
      </Button>
      <span className="text-sm text-slate-500">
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

export default function TechnicalSheetsPage() {
  const [filters, setFilters] = useState<SheetFiltersState>(EMPTY_SHEET_FILTERS);
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(filters.search, SEARCH_DEBOUNCE_MS);

  const departmentsState = useResource(() => fetchDepartments(), []);

  const sheetsState = useResource<PaginatedResponse<TechnicalSheet>>(
    () =>
      fetchTechnicalSheets({
        departmentId: filters.departmentId || undefined,
        status: filters.status || undefined,
        search: debouncedSearch.trim() || undefined,
        page,
        limit: DEFAULT_PAGE_SIZE,
      }),
    [filters.departmentId, filters.status, debouncedSearch, page],
  );

  useEffect(() => {
    setPage(1);
  }, [filters.departmentId, filters.status, debouncedSearch]);

  function handleFiltersChange(nextFilters: SheetFiltersState): void {
    setFilters(nextFilters);
  }

  async function handleDelete(sheet: TechnicalSheet): Promise<void> {
    const confirmation = window.confirm(
      `¿Eliminar la ficha ${sheet.code}? Esta acción no se puede deshacer.`,
    );
    if (!confirmation) {
      return;
    }

    try {
      await deleteTechnicalSheet(sheet.id);
      setActionError(null);
      sheetsState.reload();
    } catch (caught: unknown) {
      setActionError(toErrorMessage(caught));
    }
  }

  const sheets = sheetsState.data?.items ?? [];
  const meta = sheetsState.data?.meta;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fichas técnicas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Listado particionado por departamento, estado y responsable.
          </p>
        </div>
        <Link href="/sheets/new">
          <Button>Nueva ficha técnica</Button>
        </Link>
      </header>

      <Card
        title="Filtros"
        description="La búsqueda cubre código, título, responsable y ubicación."
      >
        <SheetFilters
          departments={departmentsState.data ?? []}
          value={filters}
          onChange={handleFiltersChange}
        />
      </Card>

      {actionError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {actionError}
        </p>
      )}

      <Card title="Resultados" description={meta ? `${meta.total} ficha(s) encontrada(s).` : undefined}>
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
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Título</th>
                    <th className="px-4 py-3">Departamento</th>
                    <th className="px-4 py-3">Responsable</th>
                    <th className="px-4 py-3">Ubicación</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {sheets.map((sheet) => (
                    <SheetRow key={sheet.id} sheet={sheet} onDelete={handleDelete} />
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
