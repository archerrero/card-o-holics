import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('GraphQL apiInfo (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('returns the name and the registered contexts', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: '{ apiInfo { name version modules } }' })
      .expect(200);

    expect(response.body).toEqual({
      data: {
        apiInfo: {
          name: 'card-o-holics',
          version: '0.0.1',
          modules: ['game', 'identity', 'lobby'],
        },
      },
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
