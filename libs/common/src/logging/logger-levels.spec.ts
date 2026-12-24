import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { loggerEnvSchema } from './logger-env.schema';
import {
  createLevelFormatter,
  defaultLogLevel,
  prettyLevels,
} from './logger-levels';

describe('Logger levels', () => {
  it.each([
    ['development', 'debug'],
    ['test', 'error'],
    ['staging', 'log'],
    ['production', 'log'],
  ])('defaults to the expected level in %s', (environment, expected) => {
    expect(defaultLogLevel(environment)).toBe(expected);
  });

  it('accepts only project levels or an omitted LOG_LEVEL', () => {
    for (const LOG_LEVEL of [undefined, 'debug', 'log', 'error']) {
      expect(loggerEnvSchema.safeParse({ LOG_LEVEL }).success).toBe(true);
    }
    for (const LOG_LEVEL of ['info', 'warn', 'fatal', 'trace', '']) {
      expect(loggerEnvSchema.safeParse({ LOG_LEVEL }).success).toBe(false);
    }
  });

  it('maps native levels consistently for JSON and pino-pretty', () => {
    const json = createLevelFormatter('production');
    const pretty = createLevelFormatter('development');
    const expected = {
      trace: 'debug',
      debug: 'debug',
      info: 'log',
      warn: 'log',
      error: 'error',
      fatal: 'error',
    };
    for (const [name, label] of Object.entries(expected)) {
      const value = pino.levels.values[name];
      expect(json(name, value).level).toBe(label);
      expect(prettyLevels.split(',')).toContain(
        `${label}:${pretty(name, value).level}`,
      );
    }
  });
});
