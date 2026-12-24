import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';
import { pino, type DestinationStream, type LoggerOptions } from 'pino';
import { loggerHooks } from './logger-hooks';
import {
  createLevelFormatter,
  defaultLogLevel,
  getHttpLogLevel,
  LOGGER_LEVELS,
  type LoggerLevel,
} from './logger-levels';
import { loggerSerializers } from './logger-serializers';
import { createLogSanitizer, redact } from './logger-sanitizer';
import { createLoggerTransport } from './logger-transport';
import { getOrCreateRequestId } from './request-id';

export function createPinoConfig(
  config: ConfigService,
  service: 'core' | 'telegram',
  destination?: DestinationStream,
): Params {
  const env = config.get<string>('NODE_ENV', 'development');

  const logLevel = config.get<LoggerLevel>('LOG_LEVEL', defaultLogLevel(env));
  const sanitizer = createLogSanitizer(config);

  const options: LoggerOptions = {
    level: LOGGER_LEVELS[logLevel],

    formatters: {
      log: sanitizer.log,
      level: createLevelFormatter(env),
    },

    base: {
      service,
      environment: env,
    },

    serializers: { ...loggerSerializers, msg: sanitizer.sanitizeText },
    hooks: loggerHooks,
    redact,
    transport: destination ? undefined : createLoggerTransport(env),
  };

  return {
    pinoHttp: {
      logger: pino(options, destination),
      wrapSerializers: false,
      autoLogging: true,
      quietReqLogger: true,
      customAttributeKeys: {
        reqId: 'requestId',
      },
      genReqId: getOrCreateRequestId,
      customLogLevel(_request, response, error) {
        return getHttpLogLevel(response.statusCode, error);
      },
    },
  };
}
