'use client';

import { FormEvent, useState } from 'react';
import type { Department, Maintenance, TechnicalSheet, TechnicalSheetStatus } from '@/lib/types';
import { createTechnicalSheet, fetchFieldDefinitions, fetchSchedule, updateTechnicalSheet } from '@/lib/api-client';
import { ApiRequestError, toErrorMessage, toFieldErrors } from '@/lib/errors';
import { useResource } from '@/lib/hooks/use-resource';
import { TECHNICAL_SHEET_STATUS_LABELS, TECHNICAL_SHEET_STATUS_OPTIONS } from '@/lib/constants';
import { MAINTENANCE_STATUS_LABELS } from '@/lib/maintenance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DynamicExtraFields } from './dynamic-extra-fields';
import { MaintenanceFields } from './maintenance-fields';
import { formatDate } from '@/lib/format';

interface TechnicalSheetFormProps {
  departments: Department[];
  initialSheet?: TechnicalSheet;
  initialActivityId?: string;
  onSaved: (sheet: TechnicalSheet) => void;
  onCancel: () => void;
}

export function TechnicalSheetForm({ departments, initialSheet, initialActivityId, onSaved, onCancel }: TechnicalSheetFormProps) {
  const [status, setStatus] = useState<TechnicalSheetStatus>(initialSheet?.status ?? 'ACTIVE');
  const [structured, setStructured] = useState(!initialSheet || !!initialSheet.maintenance);
  const [maintenance, setMaintenance] = useState<Maintenance>(
    initialSheet?.maintenance ?? { equipmentType: 'DESKTOP', backupStatus: 'PENDING' },
  );
  const [extraValues, setExtraValues] = useState(initialSheet?.extraValues ?? {});
  const [extraFieldsChanged, setExtraFieldsChanged] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activityId, setActivityId] = useState(initialSheet?.scheduleActivity?.id ?? initialActivityId ?? '');
  const schedule = useResource(fetchSchedule, []);
  const activities = schedule.data?.activities ?? [];
  const priorActivity = initialSheet?.scheduleActivity;
  const choices = priorActivity && !activities.some((item) => item.id === priorActivity.id)
    ? [priorActivity, ...activities] : activities;
  const selectedActivity = choices.find((activity) => activity.id === activityId);

  const previousDepartment = !structured ? initialSheet?.departmentId : undefined;
  const definitions = useResource(
    () => previousDepartment ? fetchFieldDefinitions(previousDepartment) : Promise.resolve([]),
    [previousDepartment],
  );
  const labels = structured ? MAINTENANCE_STATUS_LABELS : TECHNICAL_SHEET_STATUS_LABELS;
  const closing = status === 'ARCHIVED';

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    setFormError(null);
    setFieldErrors({});

    if (structured && closing && maintenance.backupStatus === 'PENDING') {
      setFormError('Confirme el estado del respaldo antes de cerrar la ficha.');
      return;
    }

    const baseInput = {
      title: text('title'),
      assignedTo: text('assignedTo'),
      location: text('location'),
      status,
      notes: text('notes'),
      maintenance: structured ? maintenance : undefined,
      scheduleActivityId: selectedActivity?.id ?? null,
    };

    setIsSubmitting(true);
    try {
      const saved = initialSheet
        ? await updateTechnicalSheet(initialSheet.id, {
            ...baseInput,
            revision: initialSheet.revision,
            logNote: text('logNote') || undefined,
            extraValues: !structured && extraFieldsChanged ? extraValues : undefined,
          })
        : await createTechnicalSheet({ ...baseInput, departmentId: text('departmentId') });
      onSaved(saved);
    } catch (caught) {
      if (caught instanceof ApiRequestError) setFieldErrors(toFieldErrors(caught.details));
      setFormError(toErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {initialSheet ? (
          <Input label="Departamento" value={initialSheet.department.name} readOnly />
        ) : (
          <Select
            label="Departamento"
            name="departmentId"
            options={departments.map(({ id, name }) => ({ value: id, label: name }))}
            placeholder="Seleccione un departamento"
            defaultValue={departments.length === 1 ? departments[0]?.id : ''}
            required
          />
        )}
        <Input label="Equipo o modelo" name="title" required minLength={3} maxLength={120}
          placeholder="Ej. OptiPlex 7090" defaultValue={initialSheet?.title} />
        <Input label="Solicitante" name="assignedTo" required minLength={2} maxLength={80}
          defaultValue={initialSheet?.assignedTo} />
        <Input label="Ubicación" name="location" required minLength={2} maxLength={120}
          defaultValue={initialSheet?.location} />
        {initialSheet && (
          <Select
            label="Estado"
            options={TECHNICAL_SHEET_STATUS_OPTIONS.map((value) => ({ value, label: labels[value] }))}
            value={status}
            onChange={(event) => setStatus(event.target.value as TechnicalSheetStatus)}
          />
        )}
      </div>

      <div className="min-w-0">
        <Select
          label="Actividad del cronograma"
          options={[
            { value: '', label: 'Fuera de cronograma' },
            ...choices.map(({ id, code, site, title }) => ({
              value: id, label: `${code} · ${site} · ${title.length > 76 ? title.slice(0, 76) + '…' : title}`,
            })),
          ]}
          value={selectedActivity?.id ?? ''}
          disabled={schedule.isLoading || !!schedule.error}
          onChange={(event) => setActivityId(event.target.value)}
        />
        {selectedActivity && (
          <div className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-slate-700">
            <p className="[overflow-wrap:anywhere]">{selectedActivity.title}</p>
            <p className="mt-1 font-medium">
              Planificado del {formatDate(selectedActivity.plannedStart)} al {formatDate(selectedActivity.plannedEnd)}
            </p>
          </div>
        )}
        {schedule.error && <p className="mt-2 text-sm text-red-700">No se pudo cargar el cronograma. Puedes guardar los demás datos de la ficha.</p>}
      </div>

      {initialSheet && !initialSheet.maintenance && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={structured} onChange={(event) => setStructured(event.target.checked)} />
          Agregar datos de mantenimiento a esta ficha
        </label>
      )}

      <Textarea
        label={structured ? 'Problema reportado por el solicitante' : 'Notas'}
        name="notes"
        required={structured}
        rows={3}
        maxLength={2000}
        defaultValue={initialSheet?.notes ?? ''}
      />

      {structured && (
        <MaintenanceFields
          value={maintenance}
          showWork={!!initialSheet}
          closing={closing}
          onChange={setMaintenance}
        />
      )}

      {previousDepartment && (
        <details className="rounded-xl border border-slate-200 p-4">
          <summary className="cursor-pointer text-sm font-medium">Campos del departamento</summary>
          <div className="mt-4">
            {definitions.isLoading && <p className="text-sm text-slate-600">Cargando campos…</p>}
            {definitions.error && <p role="alert" className="text-sm text-red-700">{definitions.error}</p>}
            {definitions.data && (
              <DynamicExtraFields
                definitions={definitions.data.map((definition) => ({ ...definition, isRequired: false }))}
                values={extraValues}
                errors={fieldErrors}
                disabled={isSubmitting}
                onValueChange={(key, value) => {
                  setExtraValues((current) => ({ ...current, [key]: value ?? null }));
                  setExtraFieldsChanged(true);
                }}
              />
            )}
          </div>
        </details>
      )}

      {initialSheet && (
        <Textarea label="Nota de bitácora" name="logNote" rows={2} maxLength={2000}
          placeholder="Registra una prueba, un avance o una observación." />
      )}

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {formError}
        </p>
      )}
      <div className="grid gap-2 sm:flex sm:items-center sm:justify-end">
        <Button variant="secondary" className="order-last min-h-11 sm:order-none" onClick={onCancel} disabled={isSubmitting}>Cancelar</Button>
        <Button type="submit" className="min-h-11" disabled={!!activityId && schedule.isLoading} isLoading={isSubmitting}>
          {!initialSheet ? 'Registrar recepción' : closing && initialSheet.status !== 'ARCHIVED' ? 'Cerrar ficha' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}
