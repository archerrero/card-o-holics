import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  health(): { ok: true } {
    return { ok: true };
  }
}
