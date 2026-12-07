'use client';

import Link from 'next/link';
import { fetchDepartmentMetrics } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { MetricCard } from '@/components/ui/metric-card';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const metricsState = useResource(() => fetchDepartmentMetrics(), []);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel general</h1>
          <p className="mt-1 text-sm text-slate-500">
            Métricas básicas de fichas técnicas por departamento.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/departments">
            <Button variant="secondary">Gestionar departamentos</Button>
          </Link>
          <Link href="/sheets/new">
            <Button>Nueva ficha técnica</Button>
          </Link>
        </div>
      </header>

      {metricsState.isLoading && <LoadingState message="Cargando métricas..." />}

      {metricsState.error && (
        <ErrorState message={metricsState.error} onRetry={metricsState.reload} />
      )}

      {!metricsState.isLoading && !metricsState.error && metricsState.data?.length === 0 && (
        <EmptyState
          title="No hay departamentos activos"
          description="Cree departamentos para comenzar a registrar fichas técnicas."
          action={
            <Link href="/departments">
              <Button variant="secondary">Ir a departamentos</Button>
            </Link>
          }
        />
      )}

      {metricsState.data && metricsState.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metricsState.data.map((metric) => (
            <MetricCard key={metric.department.id} metric={metric} />
          ))}
        </div>
      )}
    </div>
  );
}
