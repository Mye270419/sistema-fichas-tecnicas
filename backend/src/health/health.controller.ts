import { Controller, Get, Header } from '@nestjs/common';
import { Public } from '../auth/auth.guard';

@Controller('health')
export class HealthController {
  @Get()
  @Public()
  @Header('Cache-Control', 'no-store')
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
