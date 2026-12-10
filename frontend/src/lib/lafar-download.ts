import { fetchScheduleWorkbook } from './api-client';

export async function downloadLafarWorkbook(
  filters?: Parameters<typeof fetchScheduleWorkbook>[0],
): Promise<boolean> {
  const file = await fetchScheduleWorkbook(filters);
  if (!file) return false;

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LAFAR_Cronograma_y_fichas.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return true;
}
