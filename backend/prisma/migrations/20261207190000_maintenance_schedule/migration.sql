CREATE TABLE "maintenance_schedules" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "sourceHash" TEXT NOT NULL,
  "workbook" BYTEA NOT NULL,
  "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "importedBy" TEXT NOT NULL,
  CONSTRAINT "maintenance_schedules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "maintenance_schedule_activities" (
  "id" TEXT NOT NULL,
  "scheduleId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "site" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "modality" TEXT NOT NULL,
  "plannedStart" DATE NOT NULL,
  "plannedEnd" DATE NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "maintenance_schedule_activities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "maintenance_schedule_activities_scheduleId_code_key"
  ON "maintenance_schedule_activities"("scheduleId", "code");

ALTER TABLE "maintenance_schedule_activities" ADD CONSTRAINT "maintenance_schedule_activities_scheduleId_fkey"
  FOREIGN KEY ("scheduleId") REFERENCES "maintenance_schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "technical_sheets" ADD COLUMN "scheduleActivityId" TEXT;
CREATE INDEX "technical_sheets_scheduleActivityId_idx" ON "technical_sheets"("scheduleActivityId");

ALTER TABLE "technical_sheets" ADD CONSTRAINT "technical_sheets_scheduleActivityId_fkey"
  FOREIGN KEY ("scheduleActivityId") REFERENCES "maintenance_schedule_activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
