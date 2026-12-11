import { Query, Resolver } from '@nestjs/graphql';
import { ApiInfoService } from '../application/api-info.service.js';
import { ApiInfo } from './api-info.model.js';

@Resolver(() => ApiInfo)
export class ApiInfoResolver {
  constructor(private readonly apiInfoService: ApiInfoService) {}

  @Query(() => ApiInfo)
  apiInfo(): ApiInfo {
    return this.apiInfoService.getApiInfo();
  }
}
