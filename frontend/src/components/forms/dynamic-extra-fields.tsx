'use client';

import { ReactNode } from 'react';
import type {
  DepartmentFieldType,
  DepartmentFieldDefinition,
  ExtraValues,
} from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DYNAMIC_FIELDS_EMPTY_LABEL } from '@/lib/constants';

interface DynamicExtraFieldsProps {
  definitions: DepartmentFieldDefinition[];
  values: ExtraValues;
  errors: Record<string, string>;
  disabled?: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}

function FieldShell({
  label,
  isRequired,
  error,
  hint,
  children,
}: {
  label: string;
  isRequired: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-slate-700">
        {label}
        {isRequired && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

function BooleanField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  return (
    <FieldShell label={definition.label} isRequired={definition.isRequired} error={error}>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          checked={value === true}
          disabled={disabled}
          onChange={(event) => onValueChange(definition.fieldKey, event.target.checked)}
        />
        Sí
      </label>
    </FieldShell>
  );
}

function SelectField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  const options = (definition.options ?? []).map((option) => ({
    value: option,
    label: option,
  }));

  return (
    <Select
      label={definition.label}
      required={definition.isRequired}
      options={options}
      placeholder="Seleccione una opción"
      value={typeof value === 'string' ? value : ''}
      error={error}
      disabled={disabled}
      onChange={(event) => onValueChange(definition.fieldKey, event.target.value)}
    />
  );
}

function TextField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  return (
    <Input
      label={definition.label}
      required={definition.isRequired}
      type="text"
      value={typeof value === 'string' ? value : ''}
      error={error}
      disabled={disabled}
      onChange={(event) => onValueChange(definition.fieldKey, event.target.value)}
    />
  );
}

function NumberField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  return (
    <Input
      label={definition.label}
      required={definition.isRequired}
      type="number"
      value={typeof value === 'number' || typeof value === 'string' ? String(value) : ''}
      error={error}
      disabled={disabled}
      onChange={(event) => onValueChange(definition.fieldKey, event.target.value)}
    />
  );
}

function DateField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  return (
    <Input
      label={definition.label}
      required={definition.isRequired}
      type="date"
      value={typeof value === 'string' ? value : ''}
      error={error}
      disabled={disabled}
      onChange={(event) => onValueChange(definition.fieldKey, event.target.value)}
    />
  );
}

function TextareaField({
  definition,
  value,
  error,
  disabled,
  onValueChange,
}: {
  definition: DepartmentFieldDefinition;
  value: unknown;
  error?: string;
  disabled: boolean;
  onValueChange: (fieldKey: string, value: unknown) => void;
}) {
  return (
    <Textarea
      label={definition.label}
      required={definition.isRequired}
      rows={3}
      value={typeof value === 'string' ? value : ''}
      error={error}
      disabled={disabled}
      onChange={(event) => onValueChange(definition.fieldKey, event.target.value)}
    />
  );
}

function renderFieldByType(
  fieldType: DepartmentFieldType,
  props: {
    definition: DepartmentFieldDefinition;
    value: unknown;
    error?: string;
    disabled: boolean;
    onValueChange: (fieldKey: string, value: unknown) => void;
  },
): ReactNode {
  switch (fieldType) {
    case 'BOOLEAN':
      return <BooleanField {...props} />;
    case 'SELECT':
      return <SelectField {...props} />;
    case 'NUMBER':
      return <NumberField {...props} />;
    case 'DATE':
      return <DateField {...props} />;
    case 'TEXTAREA':
      return <TextareaField {...props} />;
    case 'TEXT':
      return <TextField {...props} />;
    default:
      return null;
  }
}

/**
 * Construye automáticamente los inputs correspondientes a los campos
 * extras configurados para el departamento seleccionado.
 */
export function DynamicExtraFields({
  definitions,
  values,
  errors,
  disabled = false,
  onValueChange,
}: DynamicExtraFieldsProps) {
  if (definitions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        {DYNAMIC_FIELDS_EMPTY_LABEL}
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {definitions.map((definition) => (
        <div key={definition.id} className={definition.fieldType === 'TEXTAREA' ? 'sm:col-span-2' : ''}>
          {renderFieldByType(definition.fieldType, {
            definition,
            value: values[definition.fieldKey],
            error: errors[definition.fieldKey],
            disabled,
            onValueChange,
          })}
        </div>
      ))}
    </div>
  );
}
