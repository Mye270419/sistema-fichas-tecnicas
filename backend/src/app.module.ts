import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { DepartmentsModule } from './departments/departments.module';
import { FieldDefinitionsModule } from './field-definitions/field-definitions.module';
import { TechnicalSheetsModule } from './technical-sheets/technical-sheets.module';
import { MetricsModule } from './metrics/metrics.module';
import { HealthController } from './health/health.controller';
import { AuthModule } from './auth/auth.module';
import { ScheduleModule } from './schedule/schedule.module';

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    DepartmentsModule,
    FieldDefinitionsModule,
    TechnicalSheetsModule,
    MetricsModule,
    ScheduleModule,
  ],
})
export class AppModule {}
