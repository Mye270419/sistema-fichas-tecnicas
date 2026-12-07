'use client';

import type { Department, TechnicalSheetStatus } from '@/lib/types';
import {
  TECHNICAL_SHEET_STATUS_LABELS,
  TECHNICAL_SHEET_STATUS_OPTIONS,
} from '@/lib/constants';
import { MAINTENANCE_STATUS_LABELS } from '@/lib/maintenance';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface SheetFiltersState {
  departmentId: string;
  status: '' | TechnicalSheetStatus;
  search: string;
}

export const EMPTY_SHEET_FILTERS: SheetFiltersState = {
  departmentId: '',
  status: '',
  search: '',
};

interface SheetFiltersProps {
  departments: Department[];
  value: SheetFiltersState;
  onChange: (nextValue: SheetFiltersState) => void;
}

const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  ...TECHNICAL_SHEET_STATUS_OPTIONS.map((status) => ({
    value: status,
    label: `${MAINTENANCE_STATUS_LABELS[status]} / ${TECHNICAL_SHEET_STATUS_LABELS[status].toLowerCase()}`,
  })),
];

export function SheetFilters({ departments, value, onChange }: SheetFiltersProps) {
  const departmentOptions = [
    { value: '', label: 'Todos los departamentos' },
    ...departments.map((department) => ({
      value: department.id,
      label: `${department.code} - ${department.name}`,
    })),
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Select
        label="Departamento"
        options={departmentOptions}
        value={value.departmentId}
        onChange={(event) => onChange({ ...value, departmentId: event.target.value })}
      />
      <Select
        label="Estado"
        options={STATUS_OPTIONS}
        value={value.status}
        onChange={(event) =>
          onChange({ ...value, status: event.target.value as SheetFiltersState['status'] })
        }
      />
      <Input
        label="Buscar"
        placeholder="Equipo, serie, código..."
        value={value.search}
        onChange={(event) => onChange({ ...value, search: event.target.value })}
      />
    </div>
  );
}
