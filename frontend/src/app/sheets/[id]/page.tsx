'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { DepartmentFieldDefinition, TechnicalSheet } from '@/lib/types';
import { fetchFieldDefinitions, fetchTechnicalSheet } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { formatDateTime, formatExtraValue } from '@/lib/format';
import { TECHNICAL_SHEET_STATUS_LABELS } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { StatusBadge } from '@/components/ui/status-badge';

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-3">
      <dt className="text-xs font-semibold uppercase text-slate-400">{label}</dt>
      <dd className="text-sm text-slate-700">{value}</dd>
    </div>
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
      sheet
        ? fetchFieldDefinitions(sheet.departmentId, true)
        : Promise.resolve<DepartmentFieldDefinition[]>([]),
    [sheet?.departmentId, sheet?.id],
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
      <header className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav className="mb-2 text-xs text-slate-400">
            <Link href="/sheets" className="hover:underline">
              Fichas técnicas
            </Link>
            <span className="mx-1">/</span>
            <span>{sheet.code}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{sheet.code}</h1>
            <StatusBadge status={sheet.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">{sheet.title}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => window.print()}>
            Imprimir
          </Button>
          <Link href={`/sheets/${sheet.id}/edit`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          <Link href="/sheets">
            <Button variant="ghost">Volver</Button>
          </Link>
        </div>
      </header>

      <div className="print-area flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase text-slate-400">
            Información general
          </h2>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <DetailRow label="Código" value={sheet.code} />
            <DetailRow
              label="Departamento"
              value={`${sheet.department.code} - ${sheet.department.name}`}
            />
            <DetailRow label="Título" value={sheet.title} />
            <DetailRow label="Responsable" value={sheet.assignedTo} />
            <DetailRow label="Ubicación" value={sheet.location} />
            <DetailRow label="Estado" value={TECHNICAL_SHEET_STATUS_LABELS[sheet.status]} />
            <DetailRow label="Creado" value={formatDateTime(sheet.createdAt)} />
            <DetailRow label="Actualizado" value={formatDateTime(sheet.updatedAt)} />
          </dl>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase text-slate-400">Notas</h2>
          <p className="whitespace-pre-wrap text-sm text-slate-700">
            {sheet.notes?.trim() ? sheet.notes : 'Sin notas registradas.'}
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase text-slate-400">
            Campos extras
          </h2>
          {extraValueRows.length === 0 ? (
            <p className="text-sm text-slate-500">Esta ficha no tiene valores extras registrados.</p>
          ) : (
            <dl className="grid gap-x-8 sm:grid-cols-2">
              {extraValueRows.map((row) => (
                <DetailRow key={row.id} label={row.label} value={row.value} />
              ))}
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
