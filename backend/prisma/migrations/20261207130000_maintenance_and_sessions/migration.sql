ALTER TABLE "technical_sheets" ADD COLUMN "maintenance" JSONB,
ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0;

CREATE TYPE "TechnicalSheetEventAction" AS ENUM ('CREATED', 'UPDATED', 'RECORDED', 'CLOSED', 'PREEXISTING');

CREATE TABLE "technical_sheet_events" (
    "id" TEXT NOT NULL,
    "sheetId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "action" "TechnicalSheetEventAction" NOT NULL,
    "author" TEXT,
    "note" TEXT,
    "changes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "technical_sheet_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "technical_sheet_events_sheetId_revision_key" ON "technical_sheet_events"("sheetId", "revision");

ALTER TABLE "technical_sheet_events" ADD CONSTRAINT "technical_sheet_events_sheetId_fkey"
FOREIGN KEY ("sheetId") REFERENCES "technical_sheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "technical_sheet_events" ("id", "sheetId", "revision", "action", "createdAt", "changes")
SELECT "id", "id", 0, 'PREEXISTING', CURRENT_TIMESTAMP, '{}'::jsonb FROM "technical_sheets";

CREATE TABLE "auth_sessions" (
    "tokenHash" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("tokenHash")
);

CREATE INDEX "auth_sessions_expiresAt_idx" ON "auth_sessions"("expiresAt");
