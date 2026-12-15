import { Query, Resolver } from '@nestjs/graphql';
import { Public } from '@nestjs/authentication';
import { ApiInfoService } from '../application/api-info.service.js';
import { ApiInfo } from './api-info.model.js';

@Resolver(() => ApiInfo)
export class ApiInfoResolver {
  constructor(private readonly apiInfoService: ApiInfoService) {}

  @Public()
  @Query(() => ApiInfo)
  apiInfo(): ApiInfo {
    return this.apiInfoService.getApiInfo();
  }
}
