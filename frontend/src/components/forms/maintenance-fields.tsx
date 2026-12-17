'use client';

import type { BackupStatus, EquipmentType, Maintenance } from '@/lib/types';
import { BACKUP_LABELS, EQUIPMENT_LABELS, MAINTENANCE_FIELDS } from '@/lib/maintenance';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type TextField = {
  key: 'brand' | 'serialNumber' | 'assetCode' | 'processor' | 'ram' | 'internalStorage' | 'screen' | 'keyboard';
  maxLength: number;
  placeholder?: string;
};

const IDENTITY_FIELDS: TextField[] = [
  { key: 'brand', maxLength: 150 },
  { key: 'serialNumber', maxLength: 120 },
  { key: 'assetCode', maxLength: 120 },
];
const COMPUTER_FIELDS: TextField[] = [
  { key: 'processor', maxLength: 150, placeholder: 'Intel Core i5, AMD Ryzen 5…' },
  { key: 'ram', maxLength: 120, placeholder: '16 GB DDR4' },
  { key: 'internalStorage', maxLength: 500, placeholder: 'SSD NVMe de 512 GB y HDD de 1 TB' },
  { key: 'screen', maxLength: 200, placeholder: 'Marca, tipo y tamaño' },
  { key: 'keyboard', maxLength: 200, placeholder: 'Marca y tipo de conexión' },
];

const equipmentOptions = Object.entries(EQUIPMENT_LABELS).map(([value, label]) => ({ value, label }));
const backupOptions = Object.entries(BACKUP_LABELS).map(([value, label]) => ({ value, label }));
const fieldsetClass = 'rounded-xl border border-slate-200 p-4';
const legendClass = 'px-2 text-sm font-semibold text-slate-800';

interface MaintenanceFieldsProps {
  value: Maintenance;
  showWork: boolean;
  closing: boolean;
  onChange: (value: Maintenance) => void;
}

export function MaintenanceFields({ value, showWork, closing, onChange }: MaintenanceFieldsProps) {
  const isComputer = ['DESKTOP', 'LAPTOP', 'MAC'].includes(value.equipmentType);
  const equipmentFields = [
    ...IDENTITY_FIELDS,
    ...COMPUTER_FIELDS.filter((field) => isComputer || Boolean(value[field.key])),
  ];

  function change<Field extends keyof Maintenance>(field: Field, next: Maintenance[Field]) {
    onChange({ ...value, [field]: next });
  }

  return (
    <>
      <fieldset className={fieldsetClass}>
        <legend className={legendClass}>Equipo y accesorios</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={MAINTENANCE_FIELDS.equipmentType}
            options={equipmentOptions}
            value={value.equipmentType}
            required
            onChange={(event) => change('equipmentType', event.target.value as EquipmentType)}
          />
          {equipmentFields.map(({ key, maxLength, placeholder }) => (
            <Input
              key={key}
              label={MAINTENANCE_FIELDS[key]}
              maxLength={maxLength}
              placeholder={placeholder}
              value={value[key] ?? ''}
              onChange={(event) => change(key, event.target.value)}
            />
          ))}
          {(isComputer || Boolean(value.linkedPrinters)) && (
            <div className="sm:col-span-2">
              <Textarea
                label={MAINTENANCE_FIELDS.linkedPrinters}
                placeholder="Una impresora por línea. Indica nombre, código de inventario o IP. Escribe «Ninguna» si corresponde."
                rows={2}
                maxLength={2000}
                value={value.linkedPrinters ?? ''}
                onChange={(event) => change('linkedPrinters', event.target.value)}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <Textarea
              label={MAINTENANCE_FIELDS.peripherals}
              placeholder="Ratón, cargador, cables, adaptadores. Incluye marca y estado si corresponde."
              rows={2}
              maxLength={2000}
              value={value.peripherals ?? ''}
              onChange={(event) => change('peripherals', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className={fieldsetClass}>
        <legend className={legendClass}>Respaldo de datos</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={MAINTENANCE_FIELDS.backupStatus}
            options={backupOptions.filter((option) => !closing || option.value !== 'PENDING' || value.backupStatus === 'PENDING')}
            value={value.backupStatus}
            onChange={(event) => change('backupStatus', event.target.value as BackupStatus)}
          />
          {value.backupStatus === 'DONE' && (
            <>
              <Input
                label={MAINTENANCE_FIELDS.backupName}
                required
                maxLength={200}
                value={value.backupName ?? ''}
                onChange={(event) => change('backupName', event.target.value)}
              />
              <Input
                label={MAINTENANCE_FIELDS.backupSize}
                required
                maxLength={40}
                placeholder="Ej. 2,5 GB"
                value={value.backupSize ?? ''}
                onChange={(event) => change('backupSize', event.target.value)}
              />
            </>
          )}
          <div className="sm:col-span-2">
            <Textarea
              label={MAINTENANCE_FIELDS.filesToKeep}
              placeholder="Nombres de archivos o carpetas que pidió conservar el solicitante."
              rows={2}
              maxLength={2000}
              value={value.filesToKeep ?? ''}
              onChange={(event) => change('filesToKeep', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      {showWork && (
        <fieldset className={fieldsetClass}>
          <legend className={legendClass}>Trabajo realizado</legend>
          <div className="grid gap-4">
            <Textarea
              label={MAINTENANCE_FIELDS.resolution}
              required={closing}
              rows={4}
              maxLength={4000}
              value={value.resolution ?? ''}
              onChange={(event) => change('resolution', event.target.value)}
            />
            <Textarea
              label={MAINTENANCE_FIELDS.installedPrograms}
              rows={2}
              maxLength={2000}
              value={value.installedPrograms ?? ''}
              onChange={(event) => change('installedPrograms', event.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={value.restored ?? false}
                onChange={(event) => change('restored', event.target.checked)} />
              Se restableció el equipo
            </label>
          </div>
        </fieldset>
      )}
    </>
  );
}
