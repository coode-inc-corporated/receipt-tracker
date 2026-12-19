import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';

// Keep the HTTP test independent of local .env files and PostgreSQL.
vi.mock('../src/config-dynamic-module', async () => {
  const { ConfigModule } = await import('@nestjs/config');
  return {
    configModule: ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
  };
});
vi.mock('../src/infrastructure/database/database.module', () => ({
  DatabaseModule: class TestDatabaseModule {},
}));

describe('Core (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET /', async () => {
    const response = await app.inject('/');
    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('Hello World!');
  });
});
