import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// Nest buffers logs globally. Isolate fatal startup failures and process.exit.
const probe = `
  import { bootstrapOptions, startApplication } from './libs/common/src/logging/bootstrap.ts';
  import { Logger, Module } from '@nestjs/common';
  import { NestFactory } from '@nestjs/core';
  import { FastifyAdapter } from '@nestjs/platform-fastify';

  const failure = new Error('private-startup-fixture');
  const config = process.argv[1] === 'configuration' ? Promise.reject(failure) : Promise.resolve();
  class Probe {}
  Module({
    providers: [{
      provide: 'probe',
      useFactory() {
        Logger.log('private-buffered-fixture');
        throw failure;
      },
    }],
  })(Probe);

  await startApplication('core', config, async () => {
    await NestFactory.create(Probe, new FastifyAdapter(), bootstrapOptions);
  });
`;

describe('Safe startup', () => {
  it.each(['configuration', 'bootstrap'])(
    'reports only the stage on %s failure',
    (stage) => {
      const result = spawnSync(
        process.execPath,
        [
          '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
          '--input-type=module',
          '-e',
          probe,
          stage,
        ],
        { encoding: 'utf8', timeout: 10000 },
      );

      expect(result.status).toBe(1);
      expect(result.stdout).toBe('');
      expect(result.stderr).not.toContain('private-');
      expect(JSON.parse(result.stderr)).toEqual({
        service: 'core',
        level: 'error',
        stage,
        time: expect.any(Number),
        msg: 'Не удалось запустить приложение',
      });
    },
    15000,
  );
});
