import { Module } from '@nestjs/common';
import { ApiInfoService } from './application/api-info.service.js';
import { ApiInfoResolver } from './presentation/api-info.resolver.js';
import { HealthController } from './presentation/health.controller.js';

@Module({
  controllers: [HealthController],
  providers: [ApiInfoService, ApiInfoResolver],
})
export class PlatformModule {}
