import type { DepartmentMetric } from '@/lib/types';

interface MetricCardProps {
  metric: DepartmentMetric;
}

function MetricFigure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-lg font-semibold text-slate-800">{value}</span>
      <span className="text-xs text-slate-500">{label}</span>
    </div>
  );
}

export function MetricCard({ metric }: MetricCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-3 flex items-center gap-2">
        <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-bold text-brand-700">
          {metric.department.code}
        </span>
        <h3 className="truncate text-sm font-semibold text-slate-700">
          {metric.department.name}
        </h3>
      </header>
      <div className="grid grid-cols-2 gap-3">
        <MetricFigure label="Total fichas" value={metric.totalSheets} />
        <MetricFigure label="Activas" value={metric.activeSheets} />
        <MetricFigure label="En revisión" value={metric.inReviewSheets} />
        <MetricFigure label="Archivadas" value={metric.archivedSheets} />
      </div>
    </article>
  );
}
