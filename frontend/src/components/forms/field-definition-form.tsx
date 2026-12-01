'use client';

import { FormEvent, useEffect, useState } from 'react';
import type {
  DepartmentFieldType,
  DepartmentFieldDefinition,
} from '@/lib/types';
import { createFieldDefinition, updateFieldDefinition } from '@/lib/api-client';
import { toErrorMessage } from '@/lib/errors';
import { parseOptionsInput, serializeOptionsInput } from '@/lib/format';
import { FIELD_TYPE_LABELS, FIELD_TYPE_OPTIONS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface FieldDefinitionFormProps {
  departmentId: string;
  initialDefinition?: DepartmentFieldDefinition;
  onSaved: () => void;
  onCancel: () => void;
}

interface FieldDefinitionFormState {
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired: boolean;
  optionsText: string;
  displayOrder: string;
  isActive: boolean;
}

function buildInitialState(
  initialDefinition?: DepartmentFieldDefinition,
): FieldDefinitionFormState {
  return {
    fieldKey: initialDefinition?.fieldKey ?? '',
    label: initialDefinition?.label ?? '',
    fieldType: initialDefinition?.fieldType ?? 'TEXT',
    isRequired: initialDefinition?.isRequired ?? false,
    optionsText: serializeOptionsInput(initialDefinition?.options ?? null),
    displayOrder: String(initialDefinition?.displayOrder ?? 0),
    isActive: initialDefinition?.isActive ?? true,
  };
}

const fieldTypeOptions = FIELD_TYPE_OPTIONS.map((fieldType) => ({
  value: fieldType,
  label: FIELD_TYPE_LABELS[fieldType],
}));

export function FieldDefinitionForm({
  departmentId,
  initialDefinition,
  onSaved,
  onCancel,
}: FieldDefinitionFormProps) {
  const [formState, setFormState] = useState<FieldDefinitionFormState>(() =>
    buildInitialState(initialDefinition),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = initialDefinition !== undefined;
  const isSelectField = formState.fieldType === 'SELECT';

  useEffect(() => {
    if (!isSelectField && formState.optionsText.length > 0) {
      setFormState((state) => ({ ...state, optionsText: '' }));
    }
  }, [isSelectField, formState.optionsText.length]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    const options = parseOptionsInput(formState.optionsText);

    try {
      if (isEditing && initialDefinition) {
        await updateFieldDefinition(initialDefinition.id, {
          label: formState.label.trim(),
          fieldType: formState.fieldType,
          isRequired: formState.isRequired,
          options: isSelectField ? options : undefined,
          displayOrder: Number(formState.displayOrder),
          isActive: formState.isActive,
        });
      } else {
        await createFieldDefinition(departmentId, {
          fieldKey: formState.fieldKey.trim(),
          label: formState.label.trim(),
          fieldType: formState.fieldType,
          isRequired: formState.isRequired,
          options: isSelectField ? options : undefined,
          displayOrder:
            formState.displayOrder === '' ? undefined : Number(formState.displayOrder),
          isActive: formState.isActive,
        });
      }
      onSaved();
    } catch (caught: unknown) {
      setFormError(toErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Clave del campo"
          placeholder="Ej: contractType"
          required
          maxLength={40}
          value={formState.fieldKey}
          disabled={isEditing}
          hint={
            isEditing
              ? 'La clave no se puede modificar (se usa en datos históricos).'
              : 'camelCase, sin espacios ni tildes.'
          }
          onChange={(event) =>
            setFormState((state) => ({ ...state, fieldKey: event.target.value }))
          }
        />
        <Input
          label="Etiqueta"
          placeholder="Ej: Tipo de contrato"
          required
          maxLength={80}
          value={formState.label}
          onChange={(event) => setFormState((state) => ({ ...state, label: event.target.value }))}
        />
        <Select
          label="Tipo de dato"
          required
          options={fieldTypeOptions}
          value={formState.fieldType}
          onChange={(event) =>
            setFormState((state) => ({
              ...state,
              fieldType: event.target.value as DepartmentFieldType,
            }))
          }
        />
        <Input
          label="Orden de presentación"
          type="number"
          min={0}
          value={formState.displayOrder}
          hint="Menor número = se muestra primero."
          onChange={(event) =>
            setFormState((state) => ({ ...state, displayOrder: event.target.value }))
          }
        />
      </div>

      {isSelectField && (
        <Textarea
          label="Opciones"
          required
          rows={4}
          placeholder={'Una opción por línea\nEj: Indefinido\nTérmino fijo'}
          value={formState.optionsText}
          hint="Escriba una opción por línea. Los duplicados se ignoran."
          onChange={(event) =>
            setFormState((state) => ({ ...state, optionsText: event.target.value }))
          }
        />
      )}

      <div className="flex flex-wrap gap-6">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            checked={formState.isRequired}
            onChange={(event) =>
              setFormState((state) => ({ ...state, isRequired: event.target.checked }))
            }
          />
          Campo obligatorio
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            checked={formState.isActive}
            onChange={(event) =>
              setFormState((state) => ({ ...state, isActive: event.target.checked }))
            }
          />
          Campo activo
        </label>
      </div>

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
          {isEditing ? 'Guardar cambios' : 'Crear campo'}
        </Button>
      </div>
    </form>
  );
}
