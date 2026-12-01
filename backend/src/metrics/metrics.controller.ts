import { Controller, Get, ParseUUIDPipe, Query } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { DepartmentMetricResponse } from './metrics.mapper';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('overview')
  getOverview(
    @Query('departmentId', new ParseUUIDPipe({ optional: true })) departmentId?: string,
  ): Promise<DepartmentMetricResponse[]> {
    return this.metricsService.getOverview(departmentId);
  }
}
