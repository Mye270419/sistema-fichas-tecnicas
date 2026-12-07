'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchTechnicalSheet } from '@/lib/api-client';
import { useResource } from '@/lib/hooks/use-resource';
import { Card } from '@/components/ui/card';
import { LoadingState } from '@/components/ui/loading-state';
import { ErrorState } from '@/components/ui/error-state';
import { TechnicalSheetForm } from '@/components/forms/technical-sheet-form';

export default function EditTechnicalSheetPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const sheetId = params.id;

  const sheetState = useResource(() => fetchTechnicalSheet(sheetId), [sheetId]);
  if (sheetState.isLoading) {
    return <LoadingState message="Cargando ficha técnica..." />;
  }

  if (sheetState.error) {
    return <ErrorState message={sheetState.error} onRetry={sheetState.reload} />;
  }

  const sheet = sheetState.data;

  if (!sheet) {
    return <ErrorState message="No se pudo cargar la ficha técnica." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <nav className="mb-2 text-xs text-slate-400">
          <Link href="/sheets" className="hover:underline">
            Fichas técnicas
          </Link>
          <span className="mx-1">/</span>
          <Link href={`/sheets/${sheet.id}`} className="hover:underline">
            {sheet.code}
          </Link>
          <span className="mx-1">/</span>
          <span>Editar</span>
        </nav>
        <h1 className="text-2xl font-bold text-slate-900">Editar {sheet.code}</h1>
      </header>

      <Card>
        <TechnicalSheetForm
          departments={[]}
          initialSheet={sheet}
          onSaved={(savedSheet) => router.push(`/sheets/${savedSheet.id}`)}
          onCancel={() => router.push(`/sheets/${sheet.id}`)}
        />
      </Card>
    </div>
  );
}
