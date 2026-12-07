ALTER TABLE "technical_sheets" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TYPE "TechnicalSheetEventAction" ADD VALUE 'DELETED';
