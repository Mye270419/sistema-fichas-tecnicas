'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { DepartmentFieldDefinition, TechnicalSheet } from '@/lib/types';
import { fetchFieldDefinitions, fetchTechnicalSheet } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { formatDateTime, formatExtraValue } from '@/lib/format';
import { describeMaintenanceValue, MAINTENANCE_FIELDS } from '@/lib/maintenance';
import type { Maintenance } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { SheetHistory } from '@/components/sheets/sheet-history';
import { SheetExportActions } from '@/components/sheets/sheet-export-actions';
import { detailSheetReport } from '@/lib/sheet-report';

const EQUIPMENT_FIELDS = [
  'equipmentType', 'brand', 'serialNumber', 'assetCode', 'processor', 'screen', 'keyboard', 'peripherals',
] satisfies (keyof Maintenance)[];
const BACKUP_FIELDS = ['backupStatus', 'backupName', 'backupSize', 'filesToKeep'] satisfies (keyof Maintenance)[];
const WORK_FIELDS = ['resolution', 'installedPrograms', 'restored'] satisfies (keyof Maintenance)[];

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 border-b border-slate-100 py-3">
      <dt className="text-xs font-semibold uppercase text-slate-400">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm text-slate-700 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

function MaintenanceSection({ title, data, fields }: {
  title: string;
  data: Maintenance;
  fields: (keyof Maintenance)[];
}) {
  const visibleFields = fields.filter((field) => data[field] != null && data[field] !== '');
  if (visibleFields.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold text-slate-900">{title}</h2>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        {visibleFields.map((field) => (
          <DetailRow key={field} label={MAINTENANCE_FIELDS[field]}
            value={describeMaintenanceValue(field, data[field]) ?? String(data[field])} />
        ))}
      </dl>
    </section>
  );
}

function buildExtraValueRows(
  sheet: TechnicalSheet,
  definitions: DepartmentFieldDefinition[],
): { id: string; label: string; value: string }[] {
  const rows: { id: string; label: string; value: string }[] = [];
  const renderedKeys = new Set<string>();

  for (const definition of definitions) {
    if (!(definition.fieldKey in sheet.extraValues)) {
      continue;
    }
    rows.push({
      id: definition.id,
      label: definition.label,
      value: formatExtraValue(definition.fieldType, sheet.extraValues[definition.fieldKey]),
    });
    renderedKeys.add(definition.fieldKey);
  }

  // Valores históricos cuya definición fue eliminada: se muestran con la clave.
  for (const [fieldKey, rawValue] of Object.entries(sheet.extraValues)) {
    if (renderedKeys.has(fieldKey)) {
      continue;
    }
    rows.push({
      id: fieldKey,
      label: fieldKey,
      value: formatExtraValue('TEXT', rawValue),
    });
  }

  return rows;
}

export default function TechnicalSheetDetailPage() {
  const params = useParams<{ id: string }>();
  const sheetId = params.id;

  const sheetState = useResource(() => fetchTechnicalSheet(sheetId), [sheetId]);
  const sheet = sheetState.data;

  const definitionsState = useResource(
    () =>
      sheet && Object.keys(sheet.extraValues).length > 0
        ? fetchFieldDefinitions(sheet.departmentId, true)
        : Promise.resolve<DepartmentFieldDefinition[]>([]),
    [sheet?.departmentId, sheet?.id, sheet?.revision],
  );

  if (sheetState.isLoading) {
    return <LoadingState message="Cargando ficha técnica..." />;
  }

  if (sheetState.error) {
    return <ErrorState message={sheetState.error} onRetry={sheetState.reload} />;
  }

  if (!sheet) {
    return <ErrorState message="No se pudo cargar la ficha técnica." />;
  }

  const extraValueRows = buildExtraValueRows(sheet, definitionsState.data ?? []);

  return (
    <div className="flex flex-col gap-6">
      <header className="no-print flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
        <div className="min-w-0">
          <nav className="mb-2 text-xs text-slate-400">
            <Link href="/sheets" className="hover:underline">
              Fichas técnicas
            </Link>
            <span className="mx-1">/</span>
            <span>{sheet.code}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{sheet.code}</h1>
            <StatusBadge status={sheet.status} maintenance={!!sheet.maintenance} />
          </div>
          <p className="mt-1 text-sm text-slate-500 [overflow-wrap:anywhere]">{sheet.title}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            <Link href={`/sheets/${sheet.id}/edit`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-brand-700 sm:flex-none">
              {sheet.maintenance && sheet.status !== 'ARCHIVED' ? 'Registrar avance o cierre' : 'Editar ficha'}
            </Link>
            <Button variant="ghost" className="min-h-11 px-3" onClick={() => window.print()}>Imprimir</Button>
          </div>
          <SheetExportActions
            disabled={definitionsState.isLoading && Object.keys(sheet.extraValues).length > 0}
            report={() => detailSheetReport(sheet, extraValueRows, definitionsState.data ?? [])}
          />
        </div>
      </header>

      <div className="print-area flex min-w-0 flex-col gap-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <section>
          <h2 className="mb-2 text-base font-semibold text-slate-900">Recepción</h2>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <DetailRow label="Código" value={sheet.code} />
            <DetailRow
              label="Departamento"
              value={`${sheet.department.code} - ${sheet.department.name}`}
            />
            <DetailRow label="Equipo o modelo" value={sheet.title} />
            <DetailRow label="Solicitante" value={sheet.assignedTo} />
            <DetailRow label="Ubicación" value={sheet.location} />
            <DetailRow label="Registro (hora de Bolivia)" value={formatDateTime(sheet.createdAt)} />
            <DetailRow label="Actualización (hora de Bolivia)" value={formatDateTime(sheet.updatedAt)} />
          </dl>
        </section>

        {sheet.notes && (
          <section>
            <h2 className="mb-2 text-base font-semibold text-slate-900">
              {sheet.maintenance ? 'Problema reportado por el solicitante' : 'Notas'}
            </h2>
            <p className="whitespace-pre-wrap text-sm text-slate-700 [overflow-wrap:anywhere]">{sheet.notes}</p>
          </section>
        )}

        {sheet.maintenance && (
          <>
            <MaintenanceSection title="Equipo y accesorios" data={sheet.maintenance} fields={EQUIPMENT_FIELDS} />
            <MaintenanceSection title="Respaldo de datos" data={sheet.maintenance} fields={BACKUP_FIELDS} />
            <MaintenanceSection title="Trabajo realizado" data={sheet.maintenance} fields={WORK_FIELDS} />
          </>
        )}
        {extraValueRows.length > 0 && (
          <section>
            <h2 className="mb-2 text-base font-semibold text-slate-900">Campos del departamento</h2>
            <dl className="grid gap-x-8 sm:grid-cols-2">
              {extraValueRows.map((row) => (
                <DetailRow key={row.id} label={row.label} value={row.value} />
              ))}
            </dl>
          </section>
        )}
        <SheetHistory events={sheet.history ?? []} definitions={definitionsState.data ?? []} structured={!!sheet.maintenance} />
      </div>
    </div>
  );
}
