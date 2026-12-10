import { Controller, Get, ParseUUIDPipe, Query } from '@nestjs/common';
import { IsIn, IsOptional } from 'class-validator';
import { AllowSupervisor } from '../auth/auth.guard';
import { MetricsService } from './metrics.service';
import { DepartmentMetricResponse } from './metrics.mapper';

class SupervisionQueryDto {
  @IsOptional()
  @IsIn(['7', '30', '90', 'all'])
  period?: '7' | '30' | '90' | 'all';
}

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @AllowSupervisor()
  @Get('supervision')
  getSupervision(@Query() { period = '30' }: SupervisionQueryDto) {
    return this.metricsService.getSupervision(period);
  }

  @Get('overview')
  getOverview(
    @Query('departmentId', new ParseUUIDPipe({ optional: true })) departmentId?: string,
  ): Promise<DepartmentMetricResponse[]> {
    return this.metricsService.getOverview(departmentId);
  }
}
