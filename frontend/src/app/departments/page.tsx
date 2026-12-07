'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import type { Department } from '@/lib/types';
import { deleteDepartment, fetchDepartments } from '@/lib/api-client';
import { toErrorMessage } from '@/lib/errors';
import { useResource } from '@/lib/hooks/use-resource';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { SEARCH_DEBOUNCE_MS } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { DepartmentForm } from '@/components/forms/department-form';

type ActiveFilter = '' | 'true' | 'false';

const ACTIVE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'true', label: 'Solo activos' },
  { value: 'false', label: 'Solo inactivos' },
];

function parseActiveFilter(filter: ActiveFilter): boolean | undefined {
  if (filter === 'true') return true;
  if (filter === 'false') return false;
  return undefined;
}

function DepartmentStatus({ active }: { active: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
      active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
    }`}>
      {active ? 'Activo' : 'Inactivo'}
    </span>
  );
}

function DepartmentActions({ department, onEdit, onDelete }: {
  department: Department;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <Link href={`/departments/${department.id}/fields`}
        className="inline-flex min-h-11 items-center text-sm font-medium text-brand-600 hover:underline">Campos</Link>
      <button type="button" onClick={onEdit}
        className="min-h-11 text-sm font-medium text-slate-700 hover:underline">Editar</button>
      <button type="button" onClick={onDelete}
        className="min-h-11 text-sm font-medium text-red-600 hover:underline">Eliminar</button>
    </div>
  );
}

export default function DepartmentsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);

  const departmentsState = useResource(
    () =>
      fetchDepartments({
        search: debouncedSearch.trim() || undefined,
        isActive: parseActiveFilter(activeFilter),
      }),
    [debouncedSearch, activeFilter],
  );

  const isFormOpen = isCreating || editingDepartment !== null;

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
  }

  function handleSaved(): void {
    setIsCreating(false);
    setEditingDepartment(null);
    setActionError(null);
    departmentsState.reload();
  }

  function editDepartment(department: Department) {
    setIsCreating(false);
    setEditingDepartment(department);
  }

  async function handleDelete(department: Department): Promise<void> {
    const confirmation = window.confirm(
      `¿Eliminar el departamento ${department.code} - ${department.name}? Esta acción no se puede deshacer.`,
    );
    if (!confirmation) {
      return;
    }

    try {
      await deleteDepartment(department.id);
      setActionError(null);
      departmentsState.reload();
    } catch (caught: unknown) {
      setActionError(toErrorMessage(caught));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Departamentos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Particionamiento del sistema por área responsable.
          </p>
        </div>
        <Button
          onClick={() => {
            setIsCreating((current) => !current);
            setEditingDepartment(null);
          }}
        >
          {isCreating ? 'Ocultar formulario' : 'Nuevo departamento'}
        </Button>
      </header>

      {isFormOpen && (
        <Card
          title={editingDepartment ? `Editar ${editingDepartment.code}` : 'Nuevo departamento'}
          description="Los campos con * son obligatorios."
        >
          <DepartmentForm
            initialDepartment={editingDepartment ?? undefined}
            onSaved={handleSaved}
            onCancel={() => {
              setIsCreating(false);
              setEditingDepartment(null);
            }}
          />
        </Card>
      )}

      <Card title="Listado" description="Busque por código, nombre o descripción.">
        <form
          onSubmit={handleSearchSubmit}
          className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Input
              label="Buscar"
              placeholder="Ej: CONT o Contaduría"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <div className="sm:w-56">
            <Select
              label="Estado"
              options={ACTIVE_FILTER_OPTIONS}
              value={activeFilter}
              onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
            />
          </div>
        </form>

        {actionError && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
          >
            {actionError}
          </p>
        )}

        {departmentsState.isLoading && <LoadingState message="Cargando departamentos..." />}

        {departmentsState.error && (
          <ErrorState message={departmentsState.error} onRetry={departmentsState.reload} />
        )}

        {!departmentsState.isLoading &&
          !departmentsState.error &&
          (departmentsState.data?.length ?? 0) === 0 && (
            <EmptyState
              title="No se encontraron departamentos"
              description="Ajuste los filtros o cree un nuevo departamento."
            />
          )}

        {departmentsState.data && departmentsState.data.length > 0 && (
          <>
            <ul className="space-y-3 md:hidden">
              {departmentsState.data.map((department) => (
                <li key={department.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{department.code}</span>
                    <DepartmentStatus active={department.isActive} />
                  </div>
                  <p className="mt-1 [overflow-wrap:anywhere]">{department.name}</p>
                  {department.description && (
                    <p className="mt-1 text-sm text-slate-500 [overflow-wrap:anywhere]">{department.description}</p>
                  )}
                  <DepartmentActions department={department} onEdit={() => editDepartment(department)}
                    onDelete={() => handleDelete(department)} />
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Descripción</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentsState.data.map((department) => (
                    <tr key={department.id} className="border-t border-slate-100 text-sm hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold">{department.code}</td>
                      <td className="px-4 py-3">{department.name}</td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-500">{department.description ?? '—'}</td>
                      <td className="px-4 py-3"><DepartmentStatus active={department.isActive} /></td>
                      <td className="px-4 py-3">
                        <DepartmentActions department={department} onEdit={() => editDepartment(department)}
                          onDelete={() => handleDelete(department)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
