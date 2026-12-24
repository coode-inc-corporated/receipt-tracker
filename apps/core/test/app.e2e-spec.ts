import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';
import { getOrCreateRequestId } from '@app/common';
import { PARAMS_PROVIDER_TOKEN } from 'nestjs-pino';
import { initSetup } from '../src/common/setup/init.setup';
import {
  createHttpLoggingFixture,
  HttpLoggingProbeController,
  registerHttpLoggingChecks,
} from '../../../libs/common/test/http-logging.fixture';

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
  const logging = createHttpLoggingFixture('core');

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [HttpLoggingProbeController],
    })
      .overrideProvider(PARAMS_PROVIDER_TOKEN)
      .useValue(logging.params)
      .compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({
        requestIdHeader: false,
        genReqId: getOrCreateRequestId,
      }),
      { bufferLogs: true },
    );

    initSetup(app);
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

  registerHttpLoggingChecks(() => app, logging);

  it('logs CORS preflight with a request ID', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/',
      headers: {
        origin: 'https://example.test',
        'access-control-request-method': 'GET',
      },
    });
    expect(response.statusCode).toBe(204);
    const id = logging.requestId(response.headers['x-request-id']);
    await logging.expectHttpLog(id, 204, 'debug', 'OPTIONS', '/');

    const actual = await app.inject({
      url: '/',
      headers: { origin: 'https://example.test' },
    });
    expect(actual.headers['access-control-expose-headers']).toBe(
      'X-Request-ID',
    );
  });
});
