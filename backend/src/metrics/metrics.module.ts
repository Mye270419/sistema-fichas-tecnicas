import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { SupervisionRepository } from './supervision.repository';

@Module({
  controllers: [MetricsController],
  providers: [MetricsService, SupervisionRepository],
})
export class MetricsModule {}
