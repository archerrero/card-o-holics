import { Module } from '@nestjs/common';
import { ApiInfoService } from './application/api-info.service.js';
import { ApiInfoResolver } from './presentation/api-info.resolver.js';

@Module({
  providers: [ApiInfoService, ApiInfoResolver],
})
export class PlatformModule {}
