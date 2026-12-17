import { TechnicalSheetStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { MaintenanceDto } from '../dto/maintenance.dto';
import { buildMaintenance, sheetChanges } from './maintenance';

const existing = { equipmentType: 'LAPTOP', backupStatus: 'PENDING', processor: 'Intel Core i5' };

describe('Datos de hardware de la ficha', () => {
  it('valida, guarda y registra en la bitácora los datos nuevos', () => {
    const dto = plainToInstance(MaintenanceDto, {
      ...existing,
      ram: '  16 GB DDR4  ',
      internalStorage: 'SSD NVMe de 512 GB y HDD de 1 TB',
      linkedPrinters: 'Contabilidad (IMP-08)\nRecepción (IMP-12)',
    });

    expect(validateSync(dto, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
    const maintenance = buildMaintenance(dto, TechnicalSheetStatus.ACTIVE, 'Equipo lento');
    expect(maintenance).toMatchObject({
      ...existing,
      ram: '16 GB DDR4',
      internalStorage: 'SSD NVMe de 512 GB y HDD de 1 TB',
      linkedPrinters: 'Contabilidad (IMP-08)\nRecepción (IMP-12)',
    });
    expect(sheetChanges({ maintenance: existing }, { maintenance })).toEqual({
      'maintenance.ram': { before: null, after: '16 GB DDR4' },
      'maintenance.internalStorage': { before: null, after: 'SSD NVMe de 512 GB y HDD de 1 TB' },
      'maintenance.linkedPrinters': { before: null, after: 'Contabilidad (IMP-08)\nRecepción (IMP-12)' },
    });
  });

  it('acepta fichas anteriores sin campos nuevos y evita guardar campos vacíos', () => {
    const dto = plainToInstance(MaintenanceDto, { ...existing, ram: '   ' });
    expect(validateSync(dto, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
    expect(buildMaintenance(dto, TechnicalSheetStatus.ACTIVE, 'Equipo lento')).toEqual(existing);
  });
});
