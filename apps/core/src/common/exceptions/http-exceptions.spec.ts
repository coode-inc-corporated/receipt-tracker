import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DomainException, DomainExceptionCode } from '@app/common';
import {
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { LoggerModule } from 'nestjs-pino';
import { z } from 'zod';
import { CoreConfig } from '../config/core.config';
import { CoreModule } from '../core.module';
import { initSetup } from '../setup/init.setup';

const receiptSchema = z.object({
  store: z.string().trim().min(1, 'Store is required'),
  items: z.array(
    z.object({ price: z.coerce.number().positive('Invalid price') }),
  ),
});

// Standard Schema also allows path segments wrapped in { key }.
const mixedPathSchema = {
  '~standard': {
    version: 1 as const,
    vendor: 'test',
    validate: () => ({
      issues: [
        {
          path: [{ key: 'items' }, { key: 0 }, 'price'],
          message: 'Invalid price',
        },
        { message: 'Invalid receipt' },
      ],
    }),
  },
};

@Controller()
class TestController {
  @Post('receipts')
  create(
    @Body({ schema: receiptSchema }) body: z.output<typeof receiptSchema>,
  ) {
    return body;
  }

  @Post('mixed-path')
  mixedPath(@Body({ schema: mixedPathSchema }) body: unknown) {
    return body;
  }

  @Get('domain/:code')
  domain(@Param('code', ParseIntPipe) code: DomainExceptionCode): never {
    throw new DomainException({ code, message: 'Domain error' });
  }

  @Get('conflict')
  conflict(): never {
    throw new ConflictException('Already exists');
  }

  @Get('failure')
  failure(): never {
    throw new Error('Internal details');
  }
}

describe('Core HTTP exceptions', () => {
  let app: NestFastifyApplication;
  const config = { env: 'test', isSwaggerEnabled: false };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        CoreModule,
        LoggerModule.forRoot({
          pinoHttp: { level: 'silent', autoLogging: false },
        }),
      ],
      controllers: [TestController],
    })
      .overrideProvider(CoreConfig)
      .useValue(config)
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
      { logger: false },
    );
    initSetup(app);
    await app.init();
  });

  afterEach(() => {
    config.env = 'test';
  });

  afterAll(async () => {
    await app?.close();
  });

  it.each([
    [DomainExceptionCode.NotFound, 404],
    [DomainExceptionCode.BadRequest, 400],
    [DomainExceptionCode.Forbidden, 403],
    [DomainExceptionCode.Unauthorized, 401],
    [DomainExceptionCode.InternalServerError, 500],
  ])(
    'maps domain code %i to HTTP %i before the catch-all filter',
    async (code, status) => {
      const path = `/domain/${code}`;
      const res = await app.inject(`${path}?debug=1`);

      expect(res.statusCode).toBe(status);
      expect(res.json()).toEqual({
        timestamp: expect.any(String),
        path,
        code,
        message: 'Domain error',
        extensions: [],
      });
    },
  );

  it('returns all validation issues with their field and array paths', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/receipts',
      payload: { store: ' ', items: [{ price: 0 }, { price: -1 }] },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      timestamp: expect.any(String),
      path: '/receipts',
      code: DomainExceptionCode.ValidationError,
      message: 'Validation failed',
      extensions: [
        { key: 'store', message: 'Store is required' },
        { key: 'items.0.price', message: 'Invalid price' },
        { key: 'items.1.price', message: 'Invalid price' },
      ],
    });
  });

  it('uses $ for an issue on the whole request body', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/receipts',
      payload: [],
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({
      code: DomainExceptionCode.ValidationError,
      extensions: [{ key: '$', message: expect.any(String) }],
    });
  });

  it('passes transformed values to the controller on success', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/receipts',
      payload: { store: ' Shop ', items: [{ price: '10' }] },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ store: 'Shop', items: [{ price: 10 }] });
  });

  it('supports object segments and omitted paths in Standard Schema issues', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/mixed-path',
      payload: {},
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({
      code: DomainExceptionCode.ValidationError,
      extensions: [
        { key: 'items.0.price', message: 'Invalid price' },
        { key: '$', message: 'Invalid receipt' },
      ],
    });
  });

  it('treats malformed JSON as an HTTP error', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/receipts',
      headers: { 'content-type': 'application/json' },
      payload: '{',
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({
      code: DomainExceptionCode.HttpError,
      extensions: [],
    });
  });

  it('preserves the status and message of an HTTP exception', async () => {
    const res = await app.inject('/conflict?debug=1');

    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({
      timestamp: expect.any(String),
      path: '/conflict',
      code: DomainExceptionCode.HttpError,
      message: 'Already exists',
      extensions: [],
    });
  });

  it('handles unknown routes outside the controller', async () => {
    const res = await app.inject('/missing');

    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({
      path: '/missing',
      code: DomainExceptionCode.HttpError,
    });
  });

  it.each([
    ['development', '/failure', 'Internal details'],
    ['production', null, 'Internal server error'],
  ])('formats unexpected errors in %s', async (env, path, message) => {
    config.env = env;
    const res = await app.inject('/failure');

    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({
      timestamp: expect.any(String),
      path,
      code: DomainExceptionCode.InternalServerError,
      message,
      extensions: [],
    });
  });
});
