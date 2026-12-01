-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "DepartmentFieldType" AS ENUM ('TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'SELECT', 'TEXTAREA');

-- CreateEnum
CREATE TYPE "TechnicalSheetStatus" AS ENUM ('ACTIVE', 'IN_REVIEW', 'ARCHIVED');

-- CreateTable
CREATE TABLE "departments" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department_field_definitions" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "fieldKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fieldType" "DepartmentFieldType" NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "options" JSONB,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "department_field_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "technical_sheets" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "assignedTo" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "status" "TechnicalSheetStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "extraValues" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "technical_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "departments_code_key" ON "departments"("code");

-- CreateIndex
CREATE INDEX "department_field_definitions_departmentId_isActive_displayO_idx" ON "department_field_definitions"("departmentId", "isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "department_field_definitions_departmentId_fieldKey_key" ON "department_field_definitions"("departmentId", "fieldKey");

-- CreateIndex
CREATE UNIQUE INDEX "technical_sheets_code_key" ON "technical_sheets"("code");

-- CreateIndex
CREATE INDEX "technical_sheets_departmentId_status_idx" ON "technical_sheets"("departmentId", "status");

-- CreateIndex
CREATE INDEX "technical_sheets_assignedTo_idx" ON "technical_sheets"("assignedTo");

-- AddForeignKey
ALTER TABLE "department_field_definitions" ADD CONSTRAINT "department_field_definitions_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "technical_sheets" ADD CONSTRAINT "technical_sheets_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
