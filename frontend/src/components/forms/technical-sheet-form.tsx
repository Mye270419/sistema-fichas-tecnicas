'use client';

import { FormEvent, useEffect, useState } from 'react';
import type {
  Department,
  DepartmentFieldDefinition,
  ExtraValues,
  TechnicalSheet,
  TechnicalSheetStatus,
} from '@/lib/types';
import {
  createTechnicalSheet,
  fetchFieldDefinitions,
  updateTechnicalSheet,
} from '@/lib/api-client';
import { ApiRequestError, toErrorMessage, toFieldErrors } from '@/lib/errors';
import { pickDefinedExtraValues } from '@/lib/format';
import { useResource } from '@/lib/hooks/use-resource';
import {
  DYNAMIC_FIELDS_LOADING_LABEL,
  TECHNICAL_SHEET_STATUS_LABELS,
  TECHNICAL_SHEET_STATUS_OPTIONS,
} from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState } from '@/components/ui/error-state';
import { DynamicExtraFields } from './dynamic-extra-fields';

interface TechnicalSheetFormProps {
  departments: Department[];
  initialSheet?: TechnicalSheet;
  onSaved: (sheet: TechnicalSheet) => void;
  onCancel: () => void;
}

interface SheetFormState {
  departmentId: string;
  code: string;
  title: string;
  assignedTo: string;
  location: string;
  status: TechnicalSheetStatus;
  notes: string;
}

function buildInitialState(
  departments: Department[],
  initialSheet?: TechnicalSheet,
): SheetFormState {
  const fallbackDepartmentId = departments.find((department) => department.isActive)?.id ?? '';

  return {
    departmentId: initialSheet?.departmentId ?? fallbackDepartmentId,
    code: '',
    title: initialSheet?.title ?? '',
    assignedTo: initialSheet?.assignedTo ?? '',
    location: initialSheet?.location ?? '',
    status: initialSheet?.status ?? 'ACTIVE',
    notes: initialSheet?.notes ?? '',
  };
}

function buildDepartmentOptions(departments: Department[]): {
  value: string;
  label: string;
}[] {
  return departments.map((department) => ({
    value: department.id,
    label: department.isActive
      ? `${department.code} - ${department.name}`
      : `${department.code} - ${department.name} (inactivo)`,
  }));
}

const statusOptions = TECHNICAL_SHEET_STATUS_OPTIONS.map((status) => ({
  value: status,
  label: TECHNICAL_SHEET_STATUS_LABELS[status],
}));

/**
 * Formulario reutilizable de fichas técnicas: construye dinámicamente
 * los campos extras del departamento seleccionado y gestiona errores
 * por campo devueltos por la API.
 */
export function TechnicalSheetForm({
  departments,
  initialSheet,
  onSaved,
  onCancel,
}: TechnicalSheetFormProps) {
  const [formState, setFormState] = useState<SheetFormState>(() =>
    buildInitialState(departments, initialSheet),
  );
  const [extraValues, setExtraValues] = useState<ExtraValues>(
    () => initialSheet?.extraValues ?? {},
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = initialSheet !== undefined;
  const selectedDepartmentId = formState.departmentId;

  const fieldDefinitionsState = useResource<DepartmentFieldDefinition[]>(
    () =>
      selectedDepartmentId
        ? fetchFieldDefinitions(selectedDepartmentId)
        : Promise.resolve([]),
    [selectedDepartmentId],
  );

  // Al cambiar de departamento se reinician los valores extras para
  // evitar claves ajenas al nuevo esquema de campos.
  useEffect(() => {
    setExtraValues(
      initialSheet && initialSheet.departmentId === selectedDepartmentId
        ? initialSheet.extraValues
        : {},
    );
    setFieldErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDepartmentId]);

  function handleExtraValueChange(fieldKey: string, value: unknown): void {
    setExtraValues((current) => ({ ...current, [fieldKey]: value }));
    setFieldErrors((current) => {
      if (!(fieldKey in current)) {
        return current;
      }
      const { [fieldKey]: _removed, ...remainingErrors } = current;
      return remainingErrors;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    const baseInput = {
      title: formState.title.trim(),
      assignedTo: formState.assignedTo.trim(),
      location: formState.location.trim(),
      status: formState.status,
      notes: formState.notes.trim() || undefined,
      extraValues: pickDefinedExtraValues(extraValues),
    };

    try {
      const savedSheet = isEditing
        ? await updateTechnicalSheet(initialSheet.id, baseInput)
        : await createTechnicalSheet({
            ...baseInput,
            departmentId: formState.departmentId,
            code: formState.code.trim().toUpperCase() || undefined,
          });
      onSaved(savedSheet);
    } catch (caught: unknown) {
      if (caught instanceof ApiRequestError && caught.details.length > 0) {
        setFieldErrors(toFieldErrors(caught.details));
      }
      setFormError(toErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  const departmentOptions = buildDepartmentOptions(departments);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Departamento"
          required
          placeholder="Seleccione un departamento"
          options={departmentOptions}
          value={formState.departmentId}
          error={fieldErrors.departmentId}
          disabled={isEditing}
          hint={isEditing ? 'El departamento no se puede modificar.' : undefined}
          onChange={(event) =>
            setFormState((state) => ({ ...state, departmentId: event.target.value }))
          }
        />
        {!isEditing && (
          <Input
            label="Código"
            placeholder="Automático: CONT-0001"
            maxLength={15}
            value={formState.code}
            error={fieldErrors.code}
            hint="Déjelo vacío para generarlo automáticamente."
            onChange={(event) =>
              setFormState((state) => ({ ...state, code: event.target.value.toUpperCase() }))
            }
          />
        )}
        <Input
          label="Título"
          placeholder="Ej: Servidor de facturación"
          required
          maxLength={120}
          value={formState.title}
          error={fieldErrors.title}
          onChange={(event) => setFormState((state) => ({ ...state, title: event.target.value }))}
        />
        <Input
          label="Responsable"
          placeholder="Ej: Laura Gómez"
          required
          maxLength={80}
          value={formState.assignedTo}
          error={fieldErrors.assignedTo}
          onChange={(event) =>
            setFormState((state) => ({ ...state, assignedTo: event.target.value }))
          }
        />
        <Input
          label="Ubicación"
          placeholder="Ej: Oficina 301 - Piso 3"
          required
          maxLength={120}
          value={formState.location}
          error={fieldErrors.location}
          onChange={(event) =>
            setFormState((state) => ({ ...state, location: event.target.value }))
          }
        />
        <Select
          label="Estado"
          required
          options={statusOptions}
          value={formState.status}
          error={fieldErrors.status}
          onChange={(event) =>
            setFormState((state) => ({
              ...state,
              status: event.target.value as TechnicalSheetStatus,
            }))
          }
        />
      </div>

      <Textarea
        label="Notas"
        rows={3}
        maxLength={2000}
        placeholder="Información adicional de la ficha..."
        value={formState.notes}
        error={fieldErrors.notes}
        onChange={(event) => setFormState((state) => ({ ...state, notes: event.target.value }))}
      />

      <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <legend className="px-2 text-sm font-semibold text-slate-700">
          Campos extras del departamento
        </legend>

        {!formState.departmentId && (
          <p className="text-sm text-slate-500">
            Seleccione un departamento para ver sus campos extras.
          </p>
        )}

        {formState.departmentId && fieldDefinitionsState.isLoading && (
          <p className="text-sm text-slate-500">{DYNAMIC_FIELDS_LOADING_LABEL}</p>
        )}

        {formState.departmentId && fieldDefinitionsState.error && (
          <ErrorState
            message={fieldDefinitionsState.error}
            onRetry={fieldDefinitionsState.reload}
          />
        )}

        {formState.departmentId &&
          !fieldDefinitionsState.isLoading &&
          !fieldDefinitionsState.error && (
            <DynamicExtraFields
              definitions={fieldDefinitionsState.data ?? []}
              values={extraValues}
              errors={fieldErrors}
              disabled={isSubmitting}
              onValueChange={handleExtraValueChange}
            />
          )}
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {formError}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEditing ? 'Guardar cambios' : 'Crear ficha técnica'}
        </Button>
      </div>
    </form>
  );
}
