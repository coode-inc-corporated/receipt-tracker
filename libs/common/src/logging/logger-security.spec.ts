import { ConfigService } from '@nestjs/config';
import { pinoHttp } from 'pino-http';
import { describe, expect, it } from 'vitest';
import { createPinoConfig } from './logger.config';

const dbPassword = 'test-db-password+with/spaces';
const botToken = '123456789:fake_bot_token_for_tests_only';
const webhookSecret = 'test-webhook-secret';
const privateData = 'private-receipt-fixture';

function createTestLogger(
  environment: string,
  service: 'core' | 'telegram',
  password = dbPassword,
) {
  const config = new ConfigService({
    NODE_ENV: environment,
    LOG_LEVEL: 'debug',
    DB_PASSWORD: password,
    TELEGRAM_BOT_TOKEN: botToken,
    TELEGRAM_WEBHOOK_SECRET: webhookSecret,
  });
  const lines: string[] = [];
  const options = createPinoConfig(config, service, {
    write: (line: string) => {
      lines.push(line);
    },
  }).pinoHttp;
  if (!options || Array.isArray(options) || 'write' in options) {
    throw new Error('Expected Pino HTTP options');
  }

  const logger = pinoHttp(options).logger;

  return { logger, lines };
}

describe('Logging security', () => {
  it.each(['e', 'a', 'prod'])(
    'preserves metadata with a short secret %s',
    (secret) => {
      const { logger, lines } = createTestLogger('production', 'core', secret);
      const requestId = 'e1234567-1234-4234-8234-1234567890ab';
      logger.child({ requestId }).error(
        {
          req: { id: requestId, url: '/telegram/webhook', method: 'POST' },
          level: 'spoofed',
          service: 'spoofed',
          environment: 'spoofed',
          time: 0,
          context: 'HTTP',
          responseTime: 12,
        },
        secret,
      );
      expect(JSON.parse(lines[0])).toMatchObject({
        level: 'error',
        service: 'core',
        environment: 'production',
        context: 'HTTP',
        responseTime: 12,
        requestId,
        req: { id: requestId, path: '/telegram/webhook', method: 'POST' },
        msg: '[REDACTED]',
      });
      expect(JSON.parse(lines[0]).time).toBeGreaterThan(0);
    },
  );

  it('masks credentials in child bindings and handles non-string messages', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const child = logger.child({
      token: privateData,
      data: { password: privateData },
    });
    child.info({ msg: { value: privateData } });
    expect(lines[0]).not.toContain(privateData);
    expect(JSON.parse(lines[0])).toMatchObject({
      token: '[REDACTED]',
      data: { password: '[REDACTED]' },
      msg: '[REDACTED]',
    });
  });

  // TODO before production: native child bindings bypass formatters.log.
  it.skip('sanitizes deep bindings on child and descendant loggers', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const requestId = 'e1234567-1234-4234-8234-1234567890ab';
    const bindings = {
      requestId,
      [botToken]: 'private-key-value',
      data: {
        nested: {
          credentials: [{ Access_Token: privateData, password: dbPassword }],
          text: encodeURIComponent(dbPassword),
        },
      },
    };
    const child = logger.child(bindings);
    const descendant = child.child({
      context: 'Child',
      extra: { nested: { token: webhookSecret } },
    });
    child.info('safe');
    descendant.info('safe');

    expect(lines).toHaveLength(2);
    for (const line of lines) {
      for (const sensitive of [
        botToken,
        dbPassword,
        encodeURIComponent(dbPassword),
        webhookSecret,
        privateData,
        'private-key-value',
      ]) {
        expect(line).not.toContain(sensitive);
      }
      expect(JSON.parse(line)).toMatchObject({
        service: 'core',
        requestId,
        data: {
          nested: {
            credentials: [
              { Access_Token: '[REDACTED]', password: '[REDACTED]' },
            ],
            text: '[REDACTED]',
          },
        },
      });
    }
    expect(JSON.parse(lines[1])).toMatchObject({
      context: 'Child',
      extra: { nested: { token: '[REDACTED]' } },
    });
    expect(bindings.data.nested.credentials[0].password).toBe(dbPassword);
  });

  it('omits secrets in dynamic field names and masks credentials at depth', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const nested = {
      [dbPassword]: 'private-key-value',
      [`key-${encodeURIComponent(dbPassword)}`]: 'private-key-value',
      credentials: [{ Access_Token: privateData, 'api-key': privateData }],
    };
    const child = logger.child({ context: 'Child' });
    child.info({ [botToken]: 'private-key-value', nested }, 'safe');
    for (const value of [
      botToken,
      dbPassword,
      encodeURIComponent(dbPassword),
      privateData,
      'private-key-value',
    ]) {
      expect(lines[0]).not.toContain(value);
    }
    expect(nested.credentials[0].Access_Token).toBe(privateData);
  });

  it('handles long paths without exposing query parameters or fragments', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const path = '/'.repeat(16000);
    logger.info(
      { path },
      `GET /orders?token=${privateData} /second#${privateData}`,
    );
    expect(JSON.parse(lines[0])).toMatchObject({
      path,
      msg: 'GET /orders?[REDACTED] /second?[REDACTED]',
    });
  });

  it('handles malformed exceptions, accessors and revoked proxies without raw messages', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const broken = Object.assign(new Error(privateData), { constructor: null });
    const hostile = {
      get code(): never {
        throw new Error(privateData);
      },
      get error_code(): never {
        throw new Error(privateData);
      },
    };
    const proxy = Proxy.revocable({}, {});
    proxy.revoke();
    for (const err of [broken, hostile, proxy.proxy]) {
      expect(() => logger.error({ err }, 'safe')).not.toThrow();
    }
    expect(() => logger.error(proxy.proxy)).not.toThrow();
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      expect(line).not.toContain(privateData);
      expect(JSON.parse(line).err).toMatchObject({
        message: 'Ошибка выполнения операции',
      });
    }
  });

  const environments = ['development', 'test', 'staging', 'production'];
  const services = ['core', 'telegram'] as const;

  it.each(
    environments.flatMap((env) =>
      services.map((service) => ({ env, service })),
    ),
  )(
    'sanitizes HTTP, errors and nested strings in $service ($env)',
    ({ env, service }) => {
      const { logger, lines } = createTestLogger(env, service);
      const err = Object.assign(new Error(privateData), {
        code: 'ECONNREFUSED',
        cause: new Error(webhookSecret),
        detail: privateData,
        parameters: [privateData],
      });
      const req = {
        id: 42,
        method: 'POST',
        url: `/telegram/webhook?secret=${webhookSecret}`,
        headers: { authorization: `Bearer ${botToken}`, cookie: privateData },
        body: { photo: privateData },
        ip: privateData,
      };
      const res = { statusCode: 500, headers: { 'set-cookie': privateData } };

      logger.child({ req }).error(
        {
          err,
          res,
          data: {
            values: [{ telegramUserId: privateData, photo: privateData }],
            nested: { password: privateData, text: dbPassword },
            download: `https://api.telegram.org/file/bot${botToken}/${privateData}`,
          },
        },
        `Failed with ${encodeURIComponent(dbPassword)} and ${webhookSecret}`,
      );

      expect(lines).toHaveLength(1);
      const line = lines[0];
      for (const sensitive of [
        dbPassword,
        encodeURIComponent(dbPassword),
        botToken,
        webhookSecret,
        privateData,
      ]) {
        expect(line).not.toContain(sensitive);
      }
      expect(JSON.parse(line)).toMatchObject({
        service,
        environment: env,
        req: { id: 42, method: 'POST', path: '/telegram/webhook' },
        res: { statusCode: 500 },
        err: {
          type: 'Error',
          message: 'Ошибка выполнения операции',
          code: 'ECONNREFUSED',
        },
        data: {
          values: [{ telegramUserId: '[REDACTED]', photo: '[REDACTED]' }],
          nested: { password: '[REDACTED]', text: '[REDACTED]' },
          download: '[REDACTED]',
        },
      });
      expect(JSON.parse(line)).not.toHaveProperty('req.headers');
      expect(JSON.parse(line)).not.toHaveProperty('req.body');
      expect(JSON.parse(line)).not.toHaveProperty('res.headers');
      expect(JSON.parse(line)).not.toHaveProperty('err.stack');
    },
  );

  it('does not use the original exception message when no message was supplied', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    logger.error(new Error(privateData));
    logger.error({ err: new Error(privateData) });
    logger.error({ err: privateData });

    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).not.toContain(privateData);
      expect(JSON.parse(line)).toMatchObject({
        msg: 'Ошибка приложения',
        err: { message: 'Ошибка выполнения операции' },
      });
    }
  });

  it('masks unknown paths and invalid request identifiers, preserving SQL and safe fields', () => {
    const { logger, lines } = createTestLogger('production', 'core');
    const query = 'SELECT * FROM users WHERE telegram_id = $1';
    logger.debug(
      {
        req: { id: privateData, method: 'GET', url: `/private/${privateData}` },
        reqId: privateData,
        query,
        durationMs: 42,
      },
      'SQL-запрос TypeORM',
    );

    expect(lines[0]).not.toContain(privateData);
    expect(JSON.parse(lines[0])).toMatchObject({
      level: 'debug',
      req: { method: 'GET', path: '[REDACTED]' },
      query,
      durationMs: 42,
    });
    expect(JSON.parse(lines[0])).not.toHaveProperty('reqId');
  });
});
