'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { DepartmentFieldDefinition } from '@/lib/types';
import {
  deleteFieldDefinition,
  fetchDepartment,
  fetchFieldDefinitions,
} from '@/lib/api-client';
import { toErrorMessage } from '@/lib/errors';
import { useResource } from '@/lib/hooks/use-resource';
import { FIELD_TYPE_LABELS } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { FieldDefinitionForm } from '@/components/forms/field-definition-form';

function OptionChips({ options }: { options: string[] | null }) {
  if (!options || options.length === 0) {
    return null;
  }

  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {options.map((option) => (
        <span
          key={option}
          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
        >
          {option}
        </span>
      ))}
    </div>
  );
}

function DefinitionRow({
  definition,
  onEdit,
  onDelete,
}: {
  definition: DepartmentFieldDefinition;
  onEdit: (definition: DepartmentFieldDefinition) => void;
  onDelete: (definition: DepartmentFieldDefinition) => void;
}) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-800">{definition.label}</span>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
              {definition.fieldKey}
            </code>
            {definition.isRequired && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                Obligatorio
              </span>
            )}
            {!definition.isActive && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
                Inactivo
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {FIELD_TYPE_LABELS[definition.fieldType]} · Orden {definition.displayOrder}
          </p>
          <OptionChips options={definition.options} />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onEdit(definition)}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => onDelete(definition)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
}

export default function DepartmentFieldsPage() {
  const params = useParams<{ id: string }>();
  const departmentId = params.id;

  const [isCreating, setIsCreating] = useState(false);
  const [editingDefinition, setEditingDefinition] =
    useState<DepartmentFieldDefinition | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const departmentState = useResource(() => fetchDepartment(departmentId), [departmentId]);
  const definitionsState = useResource(
    () => fetchFieldDefinitions(departmentId, true),
    [departmentId],
  );

  const isFormOpen = isCreating || editingDefinition !== null;

  function handleSaved(): void {
    setIsCreating(false);
    setEditingDefinition(null);
    setActionError(null);
    definitionsState.reload();
  }

  async function handleDelete(definition: DepartmentFieldDefinition): Promise<void> {
    const confirmation = window.confirm(
      `¿Eliminar el campo "${definition.label}"? Los valores ya guardados en las fichas se conservan.`,
    );
    if (!confirmation) {
      return;
    }

    try {
      await deleteFieldDefinition(definition.id);
      setActionError(null);
      definitionsState.reload();
    } catch (caught: unknown) {
      setActionError(toErrorMessage(caught));
    }
  }

  if (departmentState.isLoading || definitionsState.isLoading) {
    return <LoadingState message="Cargando configuración de campos..." />;
  }

  if (departmentState.error) {
    return <ErrorState message={departmentState.error} onRetry={departmentState.reload} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav className="mb-2 text-xs text-slate-400">
            <Link href="/departments" className="hover:underline">
              Departamentos
            </Link>
            <span className="mx-1">/</span>
            <span>Campos extras</span>
          </nav>
          <h1 className="text-2xl font-bold text-slate-900">
            {departmentState.data?.code} · Campos extras
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {departmentState.data?.description ??
              'Configure los campos dinámicos que usarán las fichas técnicas de este departamento.'}
          </p>
        </div>
        <Button
          onClick={() => {
            setIsCreating((current) => !current);
            setEditingDefinition(null);
          }}
        >
          {isCreating ? 'Ocultar formulario' : 'Nuevo campo'}
        </Button>
      </header>

      {isFormOpen && (
        <Card
          title={
            editingDefinition
              ? `Editar campo: ${editingDefinition.label}`
              : 'Nuevo campo extra'
          }
          description="Al eliminar o desactivar un campo, las fichas históricas conservan sus valores."
        >
          <FieldDefinitionForm
            departmentId={departmentId}
            initialDefinition={editingDefinition ?? undefined}
            onSaved={handleSaved}
            onCancel={() => {
              setIsCreating(false);
              setEditingDefinition(null);
            }}
          />
        </Card>
      )}

      <Card title="Campos configurados">
        {actionError && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
          >
            {actionError}
          </p>
        )}

        {definitionsState.error && (
          <ErrorState message={definitionsState.error} onRetry={definitionsState.reload} />
        )}

        {!definitionsState.error &&
          (definitionsState.data?.length ?? 0) === 0 && (
            <EmptyState
              title="Este departamento aún no tiene campos extras"
              description="Cree campos dinámicos (texto, número, fecha, selección...) para completar sus fichas técnicas."
            />
          )}

        {definitionsState.data && definitionsState.data.length > 0 && (
          <ul className="flex flex-col gap-3">
            {definitionsState.data.map((definition) => (
              <DefinitionRow
                key={definition.id}
                definition={definition}
                onEdit={(item) => {
                  setIsCreating(false);
                  setEditingDefinition(item);
                }}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
