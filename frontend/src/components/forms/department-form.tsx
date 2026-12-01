'use client';

import { FormEvent, useState } from 'react';
import type { Department } from '@/lib/types';
import { createDepartment, updateDepartment } from '@/lib/api-client';
import { ApiRequestError, toErrorMessage, toFieldErrors } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface DepartmentFormProps {
  initialDepartment?: Department;
  onSaved: () => void;
  onCancel: () => void;
}

interface DepartmentFormState {
  code: string;
  name: string;
  description: string;
  isActive: boolean;
}

function buildInitialState(initialDepartment?: Department): DepartmentFormState {
  return {
    code: initialDepartment?.code ?? '',
    name: initialDepartment?.name ?? '',
    description: initialDepartment?.description ?? '',
    isActive: initialDepartment?.isActive ?? true,
  };
}

export function DepartmentForm({ initialDepartment, onSaved, onCancel }: DepartmentFormProps) {
  const [formState, setFormState] = useState<DepartmentFormState>(() =>
    buildInitialState(initialDepartment),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const isEditing = initialDepartment !== undefined;

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      if (isEditing && initialDepartment) {
        await updateDepartment(initialDepartment.id, {
          name: formState.name.trim(),
          description: formState.description.trim(),
          isActive: formState.isActive,
        });
      } else {
        await createDepartment({
          code: formState.code.trim().toUpperCase(),
          name: formState.name.trim(),
          description: formState.description.trim() || undefined,
          isActive: formState.isActive,
        });
      }
      onSaved();
    } catch (caught: unknown) {
      setFormError(toErrorMessage(caught));
      if (caught instanceof ApiRequestError && caught.details.length > 0) {
        setFieldErrors(toFieldErrors(caught.details));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Código"
          placeholder="Ej: CONT"
          required
          maxLength={10}
          value={formState.code}
          error={fieldErrors.code}
          disabled={isEditing}
          hint={isEditing ? 'El código no se puede modificar.' : 'Ej: CONT, RRHH, TI'}
          onChange={(event) =>
            setFormState((state) => ({ ...state, code: event.target.value.toUpperCase() }))
          }
        />
        <Input
          label="Nombre"
          placeholder="Ej: Contaduría"
          required
          maxLength={80}
          value={formState.name}
          error={fieldErrors.name}
          onChange={(event) => setFormState((state) => ({ ...state, name: event.target.value }))}
        />
      </div>

      <Textarea
        label="Descripción"
        placeholder="Descripción breve del área..."
        maxLength={500}
        rows={2}
        value={formState.description}
        error={fieldErrors.description}
        onChange={(event) =>
          setFormState((state) => ({ ...state, description: event.target.value }))
        }
      />

      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          checked={formState.isActive}
          onChange={(event) =>
            setFormState((state) => ({ ...state, isActive: event.target.checked }))
          }
        />
        Departamento activo
      </label>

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
          {isEditing ? 'Guardar cambios' : 'Crear departamento'}
        </Button>
      </div>
    </form>
  );
}
