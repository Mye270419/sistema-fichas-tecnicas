'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Select } from '@/components/ui/select';
import { fetchSupervision } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { useResource } from '@/lib/hooks/use-resource';
import type { SupervisionMetrics, SupervisionPeriod } from '@/lib/types';

const PERIODS: { value: SupervisionPeriod; label: string }[] = [
  { value: '7', label: 'Últimos 7 días' },
  { value: '30', label: 'Últimos 30 días' },
  { value: '90', label: 'Últimos 90 días' },
  { value: 'all', label: 'Todo el historial' },
];

function formatDuration(value: number | null): string {
  if (value === null) return 'Sin datos';
  const seconds = Math.round(value);
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  if (days) return days + ' d ' + hours + ' h';
  if (hours) return hours + ' h ' + minutes + ' min';
  if (minutes) return minutes + ' min ' + seconds % 60 + ' s';
  return seconds + ' s';
}

function totalOf(metrics: SupervisionMetrics): number {
  return metrics.received + metrics.inProgress + metrics.archived;
}

export function SupervisionDashboard() {
  const [period, setPeriod] = useState<SupervisionPeriod>('30');
  const overview = useResource(() => fetchSupervision(period), [period]);
  const summary = overview.data;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Resumen de supervisión</h1>
        <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
          <div className="min-w-40 flex-1">
            <Select label="Fecha de registro" options={PERIODS} value={period}
              onChange={(event) => {
                const option = PERIODS.find(({ value }) => value === event.target.value);
                if (option) setPeriod(option.value);
              }} />
          </div>
          <Button variant="secondary" onClick={overview.reload} disabled={overview.isLoading}>Actualizar</Button>
        </div>
      </header>

      {overview.isLoading && <LoadingState message="Cargando resumen de supervisión…" />}
      {overview.error && <ErrorState message={overview.error} onRetry={overview.reload} />}
      {!overview.isLoading && !overview.error && summary?.totals && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Fichas registradas', totalOf(summary.totals)],
              ['Pendientes de cierre', summary.totals.received + summary.totals.inProgress],
              ['Cerradas o archivadas', summary.totals.archived],
              ['Tiempo promedio de cierre', formatDuration(summary.totals.averageClosureSeconds)],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="mt-2 text-xl font-semibold tabular-nums text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-sm text-slate-600">
            {summary.totals.withSchedule} fichas vinculadas al cronograma · {summary.totals.measuredClosures} cierres con tiempo registrado
            {summary.totals.lastActivityAt && <> · Última actualización {formatDateTime(summary.totals.lastActivityAt)} (Bolivia)</>}
          </p>

          <Card title="Fichas por departamento">
            {summary.departments.length === 0 ? (
              <p className="text-sm text-slate-600">No hay fichas en este periodo.</p>
            ) : (
              <div className="overflow-x-auto" role="region" aria-label="Tabla de fichas por departamento" tabIndex={0}>
                <table className="w-full min-w-[40rem] text-sm">
                  <thead className="border-b border-slate-200 text-left text-slate-700">
                    <tr>{['Departamento', 'Recibidas o activas', 'En revisión', 'Cerradas o archivadas', 'Tiempo promedio (cierres)']
                      .map((label) => <th key={label} scope="col" className="px-2 py-3 font-medium">{label}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {summary.departments.map((department) => (
                      <tr key={department.departmentCode}>
                        <th scope="row" className="px-2 py-3 text-left font-medium">{department.departmentName}</th>
                        <td className="px-2 py-3 tabular-nums">{department.received}</td>
                        <td className="px-2 py-3 tabular-nums">{department.inProgress}</td>
                        <td className="px-2 py-3 tabular-nums">{department.archived}</td>
                        <td className="px-2 py-3 tabular-nums">
                          {formatDuration(department.averageClosureSeconds)}
                          {department.measuredClosures > 0 && <> ({department.measuredClosures})</>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <p className="text-sm text-slate-600">El promedio mide el tiempo transcurrido entre el registro y el cierre documentado.</p>
        </>
      )}
    </div>
  );
}
