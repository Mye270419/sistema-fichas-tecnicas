import type { TechnicalSheetStatus } from '@/lib/types';
import { TECHNICAL_SHEET_STATUS_LABELS } from '@/lib/constants';
import { MAINTENANCE_STATUS_LABELS } from '@/lib/maintenance';

const STATUS_BADGE_CLASSES: Record<TechnicalSheetStatus, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  IN_REVIEW: 'bg-amber-100 text-amber-700',
  ARCHIVED: 'bg-slate-200 text-slate-600',
};

interface StatusBadgeProps {
  status: TechnicalSheetStatus;
  maintenance?: boolean;
}

export function StatusBadge({ status, maintenance }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_CLASSES[status]}`}
    >
      {(maintenance ? MAINTENANCE_STATUS_LABELS : TECHNICAL_SHEET_STATUS_LABELS)[status]}
    </span>
  );
}
