import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { AuthenticationModule } from '@nestjs/authentication';
import type { Request, Response } from 'express';
import { DatabaseModule } from './infrastructure/database/index.js';
import { EventsModule } from './infrastructure/events/index.js';
import {
  graphqlIntrospectionEnabled,
  graphqlSchemaFile,
} from './graphql-schema-file.js';
import { createAuthOptions } from './modules/identity/application/auth.options.js';
import { GameModule } from './modules/game/index.js';
import { IdentityModule } from './modules/identity/index.js';
import { LobbyModule } from './modules/lobby/index.js';
import { PlatformModule } from './modules/platform/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => createAuthOptions(config),
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: graphqlSchemaFile(),
      sortSchema: true,
      introspection: graphqlIntrospectionEnabled(),
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
    }),
    EventsModule,
    IdentityModule,
    LobbyModule,
    GameModule,
    PlatformModule,
  ],
})
export class AppModule {}
