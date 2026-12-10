'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { fetchSchedule, fetchSchedulePrintReport, uploadSchedule } from '@/lib/api-client';
import { toErrorMessage } from '@/lib/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import { useResource } from '@/lib/hooks/use-resource';
import { downloadLafarWorkbook } from '@/lib/lafar-download';
import { downloadGanttPdf } from '@/lib/gantt-pdf';
import type { MaintenanceSchedule } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { ScheduleGanttTable } from '@/components/sheets/schedule-gantt-table';

function ComputerProgress({ schedule }: { schedule: MaintenanceSchedule }) {
  const plan = schedule.printLayout.computerPlan;
  return (
    <Card title="Meta diaria de mantenimiento"
      description={`${plan.dailyTarget} computadoras por jornada · laptops, PC y Mac`}>
      <p className="text-sm text-slate-700">
        {plan.startsOn && <>Inicio el <strong>{formatDate(plan.startsOn)}</strong> · </>}
        <strong>{plan.scheduledDays} jornadas</strong> · meta total de <strong>{plan.totalTarget} computadoras</strong>
      </p>
      <p className="mt-2 text-sm text-slate-600">
        El avance cuenta las fichas vinculadas al cronograma por fecha de registro y de cierre, en hora de Bolivia.
      </p>
      {schedule.computerProgress.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">Todavía no hay fichas de computadoras vinculadas a este cronograma.</p>
      ) : (
        <div className="mt-3 overflow-x-auto" role="region" aria-label="Avance diario de computadoras" tabIndex={0}>
          <table className="w-full min-w-[27rem] text-left text-sm text-slate-700">
            <thead className="border-b border-slate-200">
              <tr>{['Fecha (Bolivia)', 'Meta', 'Registradas', 'Cerradas'].map(label => (
                <th key={label} scope="col" className="px-2 py-2">{label}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedule.computerProgress.map(({ date, registered, completed }) => {
                const planned = schedule.activities.some(({ plannedStart, plannedEnd }) => plannedStart <= date && date <= plannedEnd);
                return (
                  <tr key={date}>
                    <th scope="row" className="px-2 py-2 font-medium">{formatDate(date)}</th>
                    <td className="px-2 py-2">{planned ? plan.dailyTarget : 'Fuera de fecha'}</td>
                    <td className="px-2 py-2">{registered}</td>
                    <td className="px-2 py-2">{completed}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function Activities({ activities }: Pick<MaintenanceSchedule, 'activities'>) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {activities.map((activity) => (
        <li key={activity.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">{activity.code} · {activity.site}</h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
              {activity.closed} de {activity.total} fichas cerradas
            </span>
          </div>
          <p className="whitespace-pre-line text-sm text-slate-700 [overflow-wrap:anywhere]">{activity.title}</p>
          <p className="text-sm text-slate-600">
            <span className="font-medium">Planificado</span>{' '}
            <time dateTime={activity.plannedStart}>{formatDate(activity.plannedStart)}</time>
            {activity.plannedStart !== activity.plannedEnd && (
              <> al <time dateTime={activity.plannedEnd}>{formatDate(activity.plannedEnd)}</time></>
            )}
            {' · '}{activity.modality}
          </p>
          <div className="mt-auto flex flex-wrap gap-x-4">
            <Link className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 hover:underline"
              href={`/sheets?actividad=${activity.id}`}>Ver fichas</Link>
            <Link className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 hover:underline"
              href={`/sheets/new?actividad=${activity.id}`}>Registrar ficha</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function SchedulePage() {
  const schedule = useResource(fetchSchedule, []);
  const [busy, setBusy] = useState<'import' | 'xlsx' | 'pdf'>();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function importWorkbook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get('workbook');
    if (!(file instanceof File) || !file.size) return;
    setError(null);
    setNotice(null);
    setBusy('import');
    try {
      const imported = await uploadSchedule(file);
      setNotice(`Cronograma cargado con ${imported.activities.length} actividades.`);
      form.reset();
      schedule.reload();
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setBusy(undefined);
    }
  }

  async function download(format: 'xlsx' | 'pdf') {
    if (!schedule.data) return;
    setError(null);
    setBusy(format);
    try {
      if (format === 'pdf') {
        await downloadGanttPdf(await fetchSchedulePrintReport());
      } else if (!await downloadLafarWorkbook()) {
        setError('Importa un cronograma para descargar el libro.');
      }
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900">Cronograma de mantenimiento</h1>
          {schedule.data && (
            <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">
              {schedule.data.filename} · Importado el {formatDateTime(schedule.data.importedAt)}
            </p>
          )}
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button onClick={() => void download('xlsx')} className="min-h-11 flex-1 whitespace-nowrap"
            disabled={!schedule.data || !!busy} isLoading={busy === 'xlsx'}>
            Descargar Excel LAFAR
          </Button>
          <Button onClick={() => void download('pdf')} variant="secondary" className="min-h-11 flex-1 whitespace-nowrap"
            disabled={!schedule.data || !!busy} isLoading={busy === 'pdf'}>
            Exportar PDF
          </Button>
        </div>
      </header>

      {schedule.isLoading && <LoadingState message="Cargando cronograma…" />}
      {schedule.error && <ErrorState message={schedule.error} onRetry={schedule.reload} />}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!schedule.isLoading && !schedule.error && (
        <Card>
          <details open={!schedule.data || undefined}>
            <summary className="cursor-pointer py-2 text-sm font-semibold text-slate-800">
              {schedule.data ? 'Importar una nueva versión del Gantt' : 'Importar cronograma de LAFAR'}
            </summary>
            <form className="mt-2 flex flex-wrap items-end gap-3" onSubmit={importWorkbook}>
              <label className="flex w-full flex-col gap-1.5 text-sm font-medium text-slate-700 sm:w-auto">
                Excel original del Gantt (.xlsx, hasta 64 KB)
                <input name="workbook" type="file" accept=".xlsx" required
                  className="block w-full min-w-0 rounded border border-slate-200 p-2 text-sm" />
              </label>
              <Button type="submit" variant="secondary" className="min-h-11"
                disabled={!!busy} isLoading={busy === 'import'}>Importar Excel</Button>
            </form>
          </details>
        </Card>
      )}
      {!schedule.isLoading && schedule.data && (
        <>
          <ComputerProgress schedule={schedule.data} />
          <ScheduleGanttTable layout={schedule.data.printLayout} />
          <Activities activities={schedule.data.activities} />
        </>
      )}
    </div>
  );
}
