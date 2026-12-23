import { pino, type Level } from 'pino';

export const LOGGER_LEVELS = {
  debug: 'debug',
  log: 'info',
  error: 'error',
} as const satisfies Record<string, Level>;

export type LoggerLevel = keyof typeof LOGGER_LEVELS;

export const levelNames = Object.keys(LOGGER_LEVELS) as LoggerLevel[];
const values = pino.levels.values;

export const prettyLevels = levelNames
  .map((name) => `${name}:${values[LOGGER_LEVELS[name]]}`)
  .join(',');

export function defaultLogLevel(environment: string): LoggerLevel {
  if (environment === 'development') return 'debug';
  if (environment === 'test') return 'error';
  return 'log';
}

export function createLevelFormatter(environment: string) {
  // Group trace/debug, info/warn and error/fatal under the three project levels.
  return (_label: string, number: number) => {
    const level =
      number < values.info ? 'debug' : number < values.error ? 'log' : 'error';
    return {
      level:
        environment === 'development' ? values[LOGGER_LEVELS[level]] : level,
    };
  };
}

export function getHttpLogLevel(statusCode: number, error?: unknown) {
  if (error || statusCode >= 500) return LOGGER_LEVELS.error;
  return statusCode >= 400 ? LOGGER_LEVELS.log : LOGGER_LEVELS.debug;
}
