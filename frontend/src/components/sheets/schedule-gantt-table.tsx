import type { GanttPrintLayout } from '@/lib/types';
import { Card } from '@/components/ui/card';

const phaseColors = ['bg-[#235A82]', 'bg-[#10766C]', 'bg-[#604875]'];
const phaseTints = ['bg-[#D3E2EF]', 'bg-[#DAF0EB]', 'bg-[#EBE3F0]'];

export function ScheduleGanttTable({ layout }: { layout: GanttPrintLayout }) {
  const months: { month: string; span: number }[] = [];
  for (const { month } of layout.columns) {
    const previous = months[months.length - 1];
    if (previous?.month === month) previous.span += 1;
    else months.push({ month, span: 1 });
  }

  return (
    <Card title="Gantt carta">
      <div role="region" aria-label="Diagrama de Gantt desplazable" tabIndex={0}
        className="max-w-full overflow-x-auto rounded-lg border border-slate-200 focus-visible:ring-2 focus-visible:ring-brand-500">
        <table className="w-full min-w-[67rem] border-collapse text-sm">
          <caption className="sr-only">Cronograma planificado de LAFAR, {layout.period}</caption>
          <thead>
            <tr className="bg-[#16334E] text-white">
              {['ID', 'Sede', 'Actividad / Áreas y Equipos Programados', 'Modalidad'].map((header) => (
                <th key={header} rowSpan={2} scope="col" className="border border-slate-300 px-3 py-2 text-left">
                  {header}
                </th>
              ))}
              {months.map(({ month, span }, index) => (
                <th key={month} colSpan={span} className={`border border-slate-300 px-1 py-2 text-xs uppercase ${phaseColors[index % 3]}`}>
                  {month}
                </th>
              ))}
            </tr>
            <tr className="bg-[#DCE8F1] text-slate-800">
              {layout.columns.map(({ month, label }, index) => (
                <th key={index} scope="col" aria-label={`${label} de ${month}`}
                  className="whitespace-nowrap border border-slate-300 px-1.5 py-2 text-xs">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {layout.rows.map(({ code, site, title, modality, phase, blocks }) => (
              <tr key={code} className="odd:bg-white even:bg-slate-50">
                <th scope="row" className="border border-slate-200 px-3 py-2 text-left font-semibold">{code}</th>
                <td className={`whitespace-nowrap border border-slate-200 px-3 py-2 font-medium ${phaseTints[phase]}`}>{site}</td>
                <td className="min-w-64 whitespace-pre-line border border-slate-200 px-3 py-2">{title}</td>
                <td className="border border-slate-200 px-3 py-2">{modality}</td>
                {blocks.map((days, index) => (
                  <td key={index} className={`whitespace-nowrap border border-slate-200 px-1.5 py-2 text-center text-xs ${days ? phaseColors[phase] + ' font-semibold text-white' : ''}`}>
                    {days > 0 && `${days} d`}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {layout.rows.length} actividades · {layout.days} días de actividad en total · d = días
      </p>
    </Card>
  );
}
