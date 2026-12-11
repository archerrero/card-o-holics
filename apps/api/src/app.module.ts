import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'node:path';
import { EventsModule } from './infrastructure/events/index.js';
import { GameModule } from './modules/game/index.js';
import { IdentityModule } from './modules/identity/index.js';
import { LobbyModule } from './modules/lobby/index.js';
import { PlatformModule } from './modules/platform/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'schema.graphql'),
      sortSchema: true,
      introspection: true,
    }),
    EventsModule,
    IdentityModule,
    LobbyModule,
    GameModule,
    PlatformModule,
  ],
})
export class AppModule {}
