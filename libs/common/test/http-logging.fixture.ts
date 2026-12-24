import { Controller, Get, Logger, Param, Redirect, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { PinoLogger, type Params } from 'nestjs-pino';
import type { IncomingMessage } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { expect, it, vi } from 'vitest';
import { createPinoConfig } from '../src/logging/logger.config';

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface HttpLogRecord {
  level: string;
  service: string;
  requestId?: string;
  req?: { id?: string; method?: string; path?: string };
  res?: { statusCode?: number };
  responseTime?: number;
  context?: string;
  probe?: string;
  phase?: string;
  msg?: string;
}

@Controller('__logging')
export class HttpLoggingProbeController {
  private readonly logger = new Logger(HttpLoggingProbeController.name);

  @Get('parallel/:probe')
  async parallel(
    @Param('probe') probe: string,
    @Req() request: { id: string; raw: IncomingMessage },
  ) {
    this.logger.debug({ probe, phase: 'before' }, 'Начало проверки контекста');
    await delay(probe === 'first' ? 20 : 2);
    this.logger.log({ probe, phase: 'after' }, 'Завершение проверки контекста');

    return { probe, requestId: request.id, rawId: request.raw.id };
  }

  @Get('redirect')
  @Redirect('/', 302)
  redirect(): void {}

  @Get('failure')
  failure(): never {
    throw new Error('private-exception-fixture');
  }
}

export function createHttpLoggingFixture(service: 'core' | 'telegram') {
  const config = new ConfigService({
    NODE_ENV: 'test',
    LOG_LEVEL: 'debug',
    TELEGRAM_BOT_TOKEN: '123:test-token',
    TELEGRAM_WEBHOOK_SECRET: 'test-secret',
  });
  const lines: string[] = [];
  const params: Params = createPinoConfig(config, service, {
    write: (line: string) => {
      lines.push(line);
    },
  });

  function records(): HttpLogRecord[] {
    return lines.map((line) => JSON.parse(line) as HttpLogRecord);
  }

  function requestId(value: unknown): string {
    if (typeof value !== 'string') {
      throw new Error(
        'Expected X-Request-ID. Recent HTTP logs: ' +
          JSON.stringify(
            records()
              .filter((record) => record.responseTime !== undefined)
              .slice(-2),
          ),
      );
    }
    expect(value).toMatch(uuidPattern);
    return value;
  }

  async function expectHttpLog(
    id: string,
    statusCode: number,
    level: string,
    method = 'GET',
    path = '[REDACTED]',
  ): Promise<void> {
    await vi.waitFor(() => {
      const summaries = records().filter(
        (record) =>
          record.requestId === id && record.responseTime !== undefined,
      );
      expect(summaries).toHaveLength(1);
      expect(summaries[0]).toMatchObject({
        service,
        requestId: id,
        level,
        req: { id, method, path },
        res: { statusCode },
      });
      expect(summaries[0].responseTime).toBeGreaterThanOrEqual(0);
    });
  }

  return { params, lines, records, requestId, expectHttpLog };
}

export function registerHttpLoggingChecks(
  getApp: () => NestFastifyApplication,
  fixture: ReturnType<typeof createHttpLoggingFixture>,
): void {
  it('assigns a server UUID, ignores a client ID and writes one safe HTTP log', async () => {
    const response = await getApp().inject({
      url: '/?token=private-query-fixture',
      headers: {
        'x-request-id': 'client-supplied-id',
        authorization: 'Bearer private-header-fixture',
      },
    });
    expect(response.statusCode).toBe(200);
    const id = fixture.requestId(response.headers['x-request-id']);
    await fixture.expectHttpLog(id, 200, 'debug', 'GET', '/');
    expect(fixture.lines.join('')).not.toContain('private-query-fixture');
    expect(fixture.lines.join('')).not.toContain('private-header-fixture');
    expect(fixture.lines.join('')).not.toContain('client-supplied-id');
  });

  it.each([
    ['/__logging/redirect', 302, 'debug'],
    ['/missing-private-path-fixture', 404, 'log'],
    ['/__logging/failure', 500, 'error'],
  ] as const)('logs %s with status %i at %s', async (url, status, level) => {
    const response = await getApp().inject(url);
    expect(response.statusCode).toBe(status);
    const id = fixture.requestId(response.headers['x-request-id']);
    await fixture.expectHttpLog(id, status, level);
    expect(fixture.lines.join('')).not.toContain('private-exception-fixture');
    expect(fixture.lines.join('')).not.toContain(
      'missing-private-path-fixture',
    );
  });

  it('keeps Fastify, pino and application logs correlated across parallel requests', async () => {
    const responses = await Promise.all(
      ['first', 'second'].map((probe) =>
        getApp().inject(`/__logging/parallel/${probe}`),
      ),
    );
    const ids = responses.map((response) =>
      fixture.requestId(response.headers['x-request-id']),
    );
    expect(new Set(ids).size).toBe(2);

    for (const [index, probe] of ['first', 'second'].entries()) {
      expect(responses[index].statusCode).toBe(200);
      expect(responses[index].json()).toEqual({
        probe,
        requestId: ids[index],
        rawId: ids[index],
      });
      await fixture.expectHttpLog(ids[index], 200, 'debug');
      const appLogs = fixture
        .records()
        .filter(
          (record) =>
            record.requestId === ids[index] &&
            record.context === HttpLoggingProbeController.name,
        );
      expect(
        appLogs.map(({ probe, phase, level }) => ({ probe, phase, level })),
      ).toEqual([
        { probe, phase: 'before', level: 'debug' },
        { probe, phase: 'after', level: 'log' },
      ]);
    }
  });

  it('respects the configured minimum level for HTTP summaries', async () => {
    const root = PinoLogger.root;
    const previousLevel = root.level;

    try {
      root.level = 'info';
      const success = await getApp().inject('/');
      const successId = fixture.requestId(success.headers['x-request-id']);
      expect(
        fixture.records().filter((record) => record.requestId === successId),
      ).toHaveLength(0);

      const missing = await getApp().inject('/missing');
      await fixture.expectHttpLog(
        fixture.requestId(missing.headers['x-request-id']),
        404,
        'log',
      );

      root.level = 'error';
      const ignored = await getApp().inject('/missing');
      const ignoredId = fixture.requestId(ignored.headers['x-request-id']);
      expect(
        fixture.records().filter((record) => record.requestId === ignoredId),
      ).toHaveLength(0);

      const failed = await getApp().inject('/__logging/failure');
      await fixture.expectHttpLog(
        fixture.requestId(failed.headers['x-request-id']),
        500,
        'error',
      );
    } finally {
      root.level = previousLevel;
    }
  });
}
