import type { LoggerOptions } from 'pino';
import { prettyLevels } from './logger-levels';

export function createLoggerTransport(
  environment: string,
): LoggerOptions['transport'] {
  if (environment !== 'development') return undefined;

  return {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      singleLine: true,
      customLevels: prettyLevels,
    },
  };
}
