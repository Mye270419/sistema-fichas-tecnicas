import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Department } from '@prisma/client';
import { DepartmentsRepository } from './departments.repository';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentQueryDto } from './dto/department-query.dto';
import {
  DepartmentResponse,
  buildDepartmentWhere,
  toDepartmentResponse,
} from './departments.mapper';

@Injectable()
export class DepartmentsService {
  constructor(private readonly repository: DepartmentsRepository) {}

  async findAll(query: DepartmentQueryDto): Promise<DepartmentResponse[]> {
    const where = buildDepartmentWhere(query.search, query.isActive);
    const departments = await this.repository.findAll(where);
    return departments.map(toDepartmentResponse);
  }

  async findById(id: string): Promise<DepartmentResponse> {
    const department = await this.findOrThrow(id);
    return toDepartmentResponse(department);
  }

  async create(dto: CreateDepartmentDto): Promise<DepartmentResponse> {
    await this.ensureCodeIsAvailable(dto.code);
    const department = await this.repository.create({
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      description: dto.description?.trim(),
      isActive: dto.isActive ?? true,
    });
    return toDepartmentResponse(department);
  }

  async update(id: string, dto: UpdateDepartmentDto): Promise<DepartmentResponse> {
    const department = await this.findOrThrow(id);
    const updated = await this.repository.update(department.id, {
      name: dto.name?.trim(),
      description:
        dto.description === undefined ? undefined : dto.description.trim() || null,
      isActive: dto.isActive,
    });
    return toDepartmentResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const department = await this.findOrThrow(id);
    const relatedSheets = await this.repository.countRelatedSheets(department.id);
    if (relatedSheets > 0) {
      throw new ConflictException(
        `No se puede eliminar: existen ${relatedSheets} fichas técnicas asociadas.`,
      );
    }
    await this.repository.delete(department.id);
  }

  private async findOrThrow(id: string): Promise<Department> {
    const department = await this.repository.findById(id);
    if (!department) {
      throw new NotFoundException('Departamento no encontrado.');
    }
    return department;
  }

  private async ensureCodeIsAvailable(code: string): Promise<void> {
    const existing = await this.repository.findByCode(code.trim().toUpperCase());
    if (existing) {
      throw new ConflictException(`El código ${existing.code} ya está registrado.`);
    }
  }
}
