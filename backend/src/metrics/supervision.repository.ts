import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface SupervisionMetrics {
  departmentCode: string | null;
  departmentName: string | null;
  received: number;
  inProgress: number;
  archived: number;
  withSchedule: number;
  measuredClosures: number;
  averageClosureSeconds: number | null;
  lastActivityAt: Date | null;
}

@Injectable()
export class SupervisionRepository {
  constructor(private readonly prisma: PrismaService) {}

  summarize(since: Date | null): Promise<SupervisionMetrics[]> {
    const period = since
      ? Prisma.sql`AND s."createdAt" >= (${since.toISOString()}::timestamptz AT TIME ZONE 'UTC')`
      : Prisma.empty;
    return this.prisma.$queryRaw<SupervisionMetrics[]>`
      WITH cohort AS (
        SELECT s.status, s."scheduleActivityId", s."updatedAt",
               d.code, d.name,
               EXTRACT(EPOCH FROM (closure."createdAt" - s."createdAt")) AS elapsed
        FROM technical_sheets s
        JOIN departments d ON d.id = s."departmentId"
        LEFT JOIN LATERAL (
          SELECT e."createdAt"
          FROM technical_sheet_events e
          WHERE s.status = 'ARCHIVED' AND e."sheetId" = s.id AND e."createdAt" >= s."createdAt"
            AND (e.action = 'CLOSED' OR (
              e.action = 'CREATED' AND s.maintenance IS NOT NULL AND e.changes->'status'->>'after' = 'ARCHIVED'
            ))
          ORDER BY e.revision DESC
          LIMIT 1
        ) closure ON true
        WHERE s."deletedAt" IS NULL ${period}
      )
      SELECT code AS "departmentCode", name AS "departmentName",
             (COUNT(*) FILTER (WHERE status = 'ACTIVE'))::int AS received,
             (COUNT(*) FILTER (WHERE status = 'IN_REVIEW'))::int AS "inProgress",
             (COUNT(*) FILTER (WHERE status = 'ARCHIVED'))::int AS archived,
             COUNT("scheduleActivityId")::int AS "withSchedule",
             COUNT(elapsed)::int AS "measuredClosures",
             AVG(elapsed)::double precision AS "averageClosureSeconds",
             MAX("updatedAt") AS "lastActivityAt"
      FROM cohort
      GROUP BY GROUPING SETS ((), (code, name))
      ORDER BY code NULLS FIRST
    `;
  }
}
