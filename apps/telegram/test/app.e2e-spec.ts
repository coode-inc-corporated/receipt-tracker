import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Bot } from 'grammy';
import { Test, TestingModule } from '@nestjs/testing';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { TelegramModule } from '../src/telegram.module';

vi.hoisted(() => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:test-token');
  vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', 'test-secret');
});

describe('Telegram (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TelegramModule],
    })
      .overrideProvider(Bot)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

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
});
