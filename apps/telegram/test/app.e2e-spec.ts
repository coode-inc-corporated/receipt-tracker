import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Bot } from 'grammy';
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

vi.hoisted(() => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:test-token');
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', 'test-secret');
});

describe('Telegram (e2e)', () => {
  let app: NestFastifyApplication;
  const logging = createHttpLoggingFixture('telegram');

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [HttpLoggingProbeController],
    })
      .overrideProvider(Bot)
      .useValue({ handleUpdate: vi.fn().mockResolvedValue(undefined) })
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
    vi.unstubAllEnvs();
    await app?.close();
  });

  it('GET /', async () => {
    const response = await app.inject('/');
    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('Hello World!');
  });

  registerHttpLoggingChecks(() => app, logging);

  it('logs the webhook path and status without its secret or payload', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/telegram/webhook',
      headers: { 'x-telegram-bot-api-secret-token': 'test-secret' },
      payload: { update_id: 1, text: 'private-webhook-payload-fixture' },
    });
    expect(response.statusCode).toBe(200);
    const id = logging.requestId(response.headers['x-request-id']);
    await logging.expectHttpLog(id, 200, 'debug', 'POST', '/telegram/webhook');
    expect(logging.lines.join('')).not.toContain('test-secret');
    expect(logging.lines.join('')).not.toContain(
      'private-webhook-payload-fixture',
    );
  });

  it('logs rejected webhooks at log level without the supplied secret', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/telegram/webhook',
      headers: {
        'x-telegram-bot-api-secret-token': 'private-invalid-secret-fixture',
      },
      payload: { update_id: 1 },
    });
    expect(response.statusCode).toBe(401);
    const id = logging.requestId(response.headers['x-request-id']);
    await logging.expectHttpLog(id, 401, 'log', 'POST', '/telegram/webhook');
    expect(logging.lines.join('')).not.toContain(
      'private-invalid-secret-fixture',
    );
  });
});
