// ---------------------------------------------------------------------------
// Seed idempotente (upsert) para el sistema de fichas técnicas.
// Crea departamentos, definiciones de campos extras y fichas de ejemplo.
// Ejecutar: npm run prisma:seed
// ---------------------------------------------------------------------------
import { DepartmentFieldType, Prisma, PrismaClient, TechnicalSheetStatus } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedFieldDefinition {
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired: boolean;
  options?: string[];
  displayOrder: number;
}

interface SeedTechnicalSheet {
  code: string;
  title: string;
  assignedTo: string;
  location: string;
  status: TechnicalSheetStatus;
  notes: string;
  extraValues: Record<string, unknown>;
}

interface SeedDepartment {
  code: string;
  name: string;
  description: string;
  fieldDefinitions: SeedFieldDefinition[];
  technicalSheets: SeedTechnicalSheet[];
}

const SEED_DEPARTMENTS: SeedDepartment[] = [
  {
    code: 'CONT',
    name: 'Contaduría',
    description: 'Área encargada de la contabilidad, impuestos y cierre financiero.',
    fieldDefinitions: [
      {
        fieldKey: 'accountingSoftware',
        label: 'Software contable',
        fieldType: DepartmentFieldType.SELECT,
        isRequired: true,
        options: ['SAP', 'Siigo', 'Alegra', 'QuickBooks'],
        displayOrder: 1,
      },
      {
        fieldKey: 'costCenter',
        label: 'Centro de costos',
        fieldType: DepartmentFieldType.TEXT,
        isRequired: true,
        displayOrder: 2,
      },
      {
        fieldKey: 'closingDay',
        label: 'Día de cierre contable',
        fieldType: DepartmentFieldType.NUMBER,
        isRequired: false,
        displayOrder: 3,
      },
      {
        fieldKey: 'requiresAudit',
        label: 'Requiere auditoría interna',
        fieldType: DepartmentFieldType.BOOLEAN,
        isRequired: false,
        displayOrder: 4,
      },
      {
        fieldKey: 'lastReconciliationDate',
        label: 'Última fecha de conciliación',
        fieldType: DepartmentFieldType.DATE,
        isRequired: false,
        displayOrder: 5,
      },
      {
        fieldKey: 'accountingRemarks',
        label: 'Observaciones contables',
        fieldType: DepartmentFieldType.TEXTAREA,
        isRequired: false,
        displayOrder: 6,
      },
    ],
    technicalSheets: [
      {
        code: 'CONT-0001',
        title: 'Servidor de facturación electrónica',
        assignedTo: 'Laura Gómez',
        location: 'Oficina 301 - Piso 3',
        status: TechnicalSheetStatus.ACTIVE,
        notes: 'Equipo dedicado al envío de facturas al DIAN.',
        extraValues: {
          accountingSoftware: 'Siigo',
          costCenter: 'CC-CONT-01',
          closingDay: 25,
          requiresAudit: true,
          lastReconciliationDate: '2026-11-15',
          accountingRemarks: 'Se debe respaldar antes de cada cierre mensual.',
        },
      },
      {
        code: 'CONT-0002',
        title: 'Estación de trabajo de conciliación bancaria',
        assignedTo: 'Andrés Ramírez',
        location: 'Oficina 302 - Piso 3',
        status: TechnicalSheetStatus.IN_REVIEW,
        notes: 'Pendiente de renovación de licencia del software contable.',
        extraValues: {
          accountingSoftware: 'SAP',
          costCenter: 'CC-CONT-02',
          closingDay: 30,
          requiresAudit: true,
          lastReconciliationDate: '2026-10-31',
          accountingRemarks: 'Conciliación mensual con tesorería.',
        },
      },
    ],
  },
  {
    code: 'RRHH',
    name: 'Recursos Humanos',
    description: 'Área de talento humano, nómina y procesos de selección.',
    fieldDefinitions: [
      {
        fieldKey: 'contractType',
        label: 'Tipo de contrato',
        fieldType: DepartmentFieldType.SELECT,
        isRequired: true,
        options: ['Indefinido', 'Término fijo', 'Prestación de servicios', 'Aprendizaje'],
        displayOrder: 1,
      },
      {
        fieldKey: 'payrollDay',
        label: 'Día de pago de nómina',
        fieldType: DepartmentFieldType.NUMBER,
        isRequired: false,
        displayOrder: 2,
      },
      {
        fieldKey: 'recruitingChannel',
        label: 'Canal de reclutamiento',
        fieldType: DepartmentFieldType.SELECT,
        isRequired: false,
        options: ['LinkedIn', 'Referido', 'Portal de empleo', 'Bolsa universitaria'],
        displayOrder: 3,
      },
      {
        fieldKey: 'hasPsychometricTest',
        label: 'Aplica prueba psicométrica',
        fieldType: DepartmentFieldType.BOOLEAN,
        isRequired: false,
        displayOrder: 4,
      },
      {
        fieldKey: 'hiringDate',
        label: 'Fecha de ingreso',
        fieldType: DepartmentFieldType.DATE,
        isRequired: false,
        displayOrder: 5,
      },
      {
        fieldKey: 'internalRemarks',
        label: 'Observaciones internas',
        fieldType: DepartmentFieldType.TEXTAREA,
        isRequired: false,
        displayOrder: 6,
      },
    ],
    technicalSheets: [
      {
        code: 'RRHH-0001',
        title: 'Portátil de selección de personal',
        assignedTo: 'Mariana Torres',
        location: 'Recepción - Piso 1',
        status: TechnicalSheetStatus.ACTIVE,
        notes: 'Se usa para entrevistas y pruebas de selección.',
        extraValues: {
          contractType: 'Indefinido',
          payrollDay: 15,
          recruitingChannel: 'LinkedIn',
          hasPsychometricTest: true,
          hiringDate: '2025-03-01',
          internalRemarks: 'Equipo con acceso al portal de candidatos.',
        },
      },
      {
        code: 'RRHH-0002',
        title: 'Estación de trabajo de nómina',
        assignedTo: 'Carlos Mendoza',
        location: 'Oficina 104 - Piso 1',
        status: TechnicalSheetStatus.ARCHIVED,
        notes: 'Equipo reemplazado, en proceso de baja.',
        extraValues: {
          contractType: 'Prestación de servicios',
          payrollDay: 30,
          recruitingChannel: 'Portal de empleo',
          hasPsychometricTest: false,
          hiringDate: '2024-07-15',
          internalRemarks: 'Pendiente trasladar licencias al nuevo equipo.',
        },
      },
    ],
  },
  {
    code: 'TI',
    name: 'Sistemas',
    description: 'Área de tecnología de la información e infraestructura.',
    fieldDefinitions: [
      {
        fieldKey: 'systemName',
        label: 'Nombre del sistema',
        fieldType: DepartmentFieldType.TEXT,
        isRequired: true,
        displayOrder: 1,
      },
      {
        fieldKey: 'environment',
        label: 'Ambiente',
        fieldType: DepartmentFieldType.SELECT,
        isRequired: true,
        options: ['Producción', 'Staging', 'Desarrollo'],
        displayOrder: 2,
      },
      {
        fieldKey: 'criticality',
        label: 'Criticialidad',
        fieldType: DepartmentFieldType.SELECT,
        isRequired: true,
        options: ['Alta', 'Media', 'Baja'],
        displayOrder: 3,
      },
      {
        fieldKey: 'lastBackupDate',
        label: 'Última fecha de respaldo',
        fieldType: DepartmentFieldType.DATE,
        isRequired: false,
        displayOrder: 4,
      },
    ],
    technicalSheets: [
      {
        code: 'TI-0001',
        title: 'Servidor de aplicaciones',
        assignedTo: 'Diego Herrera',
        location: 'Sala de servidores - Piso 2',
        status: TechnicalSheetStatus.ACTIVE,
        notes: 'Infraestructura principal del sistema de fichas.',
        extraValues: {
          systemName: 'API Fichas Técnicas',
          environment: 'Producción',
          criticality: 'Alta',
          lastBackupDate: '2026-11-28',
        },
      },
      {
        code: 'TI-0002',
        title: 'Portátil de desarrollo',
        assignedTo: 'Sofía Castillo',
        location: 'Oficina 205 - Piso 2',
        status: TechnicalSheetStatus.IN_REVIEW,
        notes: 'Revisión de garantía pendiente.',
        extraValues: {
          systemName: 'Estación de desarrollo',
          environment: 'Desarrollo',
          criticality: 'Media',
          lastBackupDate: '2026-11-20',
        },
      },
    ],
  },
];

async function upsertDepartment(seed: SeedDepartment): Promise<string> {
  const department = await prisma.department.upsert({
    where: { code: seed.code },
    update: { name: seed.name, description: seed.description, isActive: true },
    create: { code: seed.code, name: seed.name, description: seed.description, isActive: true },
  });
  console.log(`[seed] Departamento listo: ${department.code} - ${department.name}`);
  return department.id;
}

async function upsertFieldDefinition(
  departmentId: string,
  field: SeedFieldDefinition,
): Promise<void> {
  await prisma.departmentFieldDefinition.upsert({
    where: { departmentId_fieldKey: { departmentId, fieldKey: field.fieldKey } },
    update: {
      label: field.label,
      fieldType: field.fieldType,
      isRequired: field.isRequired,
      options: field.options ?? Prisma.DbNull,
      displayOrder: field.displayOrder,
      isActive: true,
    },
    create: {
      departmentId,
      fieldKey: field.fieldKey,
      label: field.label,
      fieldType: field.fieldType,
      isRequired: field.isRequired,
      options: field.options ?? Prisma.DbNull,
      displayOrder: field.displayOrder,
      isActive: true,
    },
  });
}

async function upsertTechnicalSheet(
  departmentId: string,
  sheet: SeedTechnicalSheet,
): Promise<void> {
  await prisma.technicalSheet.upsert({
    where: { code: sheet.code },
    update: {
      title: sheet.title,
      assignedTo: sheet.assignedTo,
      location: sheet.location,
      status: sheet.status,
      notes: sheet.notes,
      extraValues: sheet.extraValues as Prisma.InputJsonValue,
      departmentId,
    },
    create: {
      code: sheet.code,
      departmentId,
      title: sheet.title,
      assignedTo: sheet.assignedTo,
      location: sheet.location,
      status: sheet.status,
      notes: sheet.notes,
      extraValues: sheet.extraValues as Prisma.InputJsonValue,
    },
  });
  console.log(`[seed] Ficha técnica listo: ${sheet.code} - ${sheet.title}`);
}

async function seedDepartment(seed: SeedDepartment): Promise<void> {
  const departmentId = await upsertDepartment(seed);

  for (const field of seed.fieldDefinitions) {
    await upsertFieldDefinition(departmentId, field);
  }
  console.log(`[seed] ${seed.fieldDefinitions.length} campos extras listos para ${seed.code}`);

  for (const sheet of seed.technicalSheets) {
    await upsertTechnicalSheet(departmentId, sheet);
  }
}

async function main(): Promise<void> {
  console.log('[seed] Iniciando seed idempotente...');

  for (const department of SEED_DEPARTMENTS) {
    await seedDepartment(department);
  }

  console.log('[seed] Seed completado sin conflictos.');
}

main()
  .catch((error: unknown) => {
    console.error('[seed] Error durante el seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
