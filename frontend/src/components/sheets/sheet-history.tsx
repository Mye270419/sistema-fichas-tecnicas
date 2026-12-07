import { formatDateTime } from '@/lib/format';
import type { DepartmentFieldDefinition, SheetHistoryEvent } from '@/lib/types';
import { formatHistoryValue, historyFieldLabels, HISTORY_ACTION_LABELS } from '@/lib/sheet-history';

export function SheetHistory({ events, definitions, structured }: {
  events: SheetHistoryEvent[];
  definitions: DepartmentFieldDefinition[];
  structured: boolean;
}) {
  const fieldLabels = historyFieldLabels(definitions);

  return (
    <section aria-labelledby="sheet-history">
      <h2 id="sheet-history" className="mb-3 text-base font-semibold text-slate-900">Bitácora</h2>
      {events.length === 0 && <p className="text-sm text-slate-600">Todavía no hay movimientos registrados.</p>}
      <ol className="space-y-3">
        {events.map((event) => {
          const changes = Object.entries(event.changes);
          return (
            <li key={event.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{HISTORY_ACTION_LABELS[event.action]}</h3>
                <p className="text-xs text-slate-600">
                  {event.author && <span>{event.author} · </span>}
                  <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                </p>
              </div>
              {event.note && <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-700">{event.note}</p>}
              {event.action === 'PREEXISTING' && (
                <p className="mt-2 text-sm text-slate-600">Los movimientos anteriores a la incorporación no están registrados.</p>
              )}
              {changes.length > 0 && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer font-medium text-brand-700">
                    {event.action === 'CREATED' ? 'Datos de recepción' : 'Ver cambios'} ({changes.length})
                  </summary>
                  <dl className="mt-2 divide-y divide-slate-100">
                    {changes.map(([field, { before, after }]) => (
                      <div key={field} className="grid min-w-0 gap-1 py-2 sm:grid-cols-3">
                        <dt className="font-medium text-slate-700">{fieldLabels[field] ?? field.replace(/^extraValues\./, '')}</dt>
                        {before != null && (
                          <dd className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-slate-500">
                            <span className="sr-only">Antes: </span>{formatHistoryValue(field, before, structured)}
                          </dd>
                        )}
                        <dd className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-slate-900">
                          <span className="sr-only">Guardado: </span>{formatHistoryValue(field, after, structured)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
