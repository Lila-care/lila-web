import type { DashboardStatsDto } from "@/api/dashboard";
import { formatDateLong } from "@/Admin/dashboardFormat";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@lila-care/design-system";

// The day-by-day table the page had before the redesign. The frame does not draw it, so it
// lives in a closed disclosure under the blocks instead of being dropped.
export function RecordsDailyBreakdown({ stats }: { stats: DashboardStatsDto }) {
  return (
    <details
      className="rounded-2xl bg-surface-default p-4"
      data-testid="reports-content"
    >
      <summary className="type-body-md-strong cursor-pointer rounded-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
        Desglose diario de actividad
      </summary>
      <div className="mt-3 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Usuarias nuevas</TableHead>
              <TableHead>Reportes de ciclo</TableHead>
              <TableHead>Conversaciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.newUsers.byDay.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-text-secondary"
                  data-testid="reports-empty"
                >
                  Sin datos en este rango.
                </TableCell>
              </TableRow>
            )}
            {stats.newUsers.byDay.map((day, i) => (
              <TableRow key={day.date} data-testid="report-row">
                <TableCell>{formatDateLong(day.date)}</TableCell>
                <TableCell>{day.count}</TableCell>
                <TableCell>{stats.cycleReports.byDay[i]?.count ?? 0}</TableCell>
                <TableCell>{stats.conversations.byDay[i]?.count ?? 0}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </details>
  );
}
