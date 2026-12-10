'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { fetchDepartments } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { TechnicalSheetForm } from '@/components/forms/technical-sheet-form';

function NewTechnicalSheetContent() {
  const router = useRouter();
  const activity = useSearchParams().get('actividad') ?? undefined;
  const departmentsState = useResource(() => fetchDepartments({ isActive: true }), []);

  if (departmentsState.isLoading) {
    return <LoadingState message="Cargando departamentos..." />;
  }

  if (departmentsState.error) {
    return <ErrorState message={departmentsState.error} onRetry={departmentsState.reload} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <nav className="mb-2 text-xs text-slate-400">
          <Link href="/sheets" className="hover:underline">
            Fichas técnicas
          </Link>
          <span className="mx-1">/</span>
          <span>Nueva</span>
        </nav>
        <h1 className="text-2xl font-bold text-slate-900">Nueva ficha técnica</h1>
      </header>

      <Card>
        {departmentsState.data?.length ? (
          <TechnicalSheetForm
            departments={departmentsState.data}
            initialActivityId={activity}
            onSaved={(sheet) => router.push(`/sheets/${sheet.id}`)}
            onCancel={() => router.push('/sheets')}
          />
        ) : (
          <p className="text-sm text-slate-700">
            Para registrar una recepción, crea o activa un{' '}
            <Link href="/departments" className="font-medium text-brand-700 underline">departamento</Link>.
          </p>
        )}
      </Card>
    </div>
  );
}

export default function NewTechnicalSheetPage() {
  return <Suspense fallback={<LoadingState message="Cargando ficha técnica..." />}><NewTechnicalSheetContent /></Suspense>;
}
