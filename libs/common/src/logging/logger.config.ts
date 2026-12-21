import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';
import {
  pino,
  type DestinationStream,
  type Logger,
  type LoggerOptions,
} from 'pino';
import { LOGGER_LEVELS, type LoggerLevel } from './logger-levels';
import { loggerSerializers } from './logger-serializers';
import { createLogSanitizer, redact } from './logger-sanitizer';
import { getOrCreateRequestId } from './request-id';
import { getHttpLogLevel } from './http-logging.setup';

export function createPinoConfig(
  config: ConfigService,
  service: 'core' | 'telegram',
  destination?: DestinationStream,
): Params {
  const env = config.get<string>('NODE_ENV', 'development');

  const defaultLevel: LoggerLevel =
    env === 'development' ? 'debug' : env === 'test' ? 'error' : 'log';

  const logLevel = config.get<LoggerLevel>('LOG_LEVEL', defaultLevel);
  const sanitizer = createLogSanitizer(config);

  const options: LoggerOptions = {
    level: LOGGER_LEVELS[logLevel],

    formatters: {
      log: sanitizer.log,
      level(_label, number) {
        if (number < 30) {
          return { level: env === 'development' ? 20 : 'debug' };
        }

        if (number < 50) {
          return { level: env === 'development' ? 30 : 'log' };
        }

        return { level: env === 'development' ? 50 : 'error' };
      },
    },

    base: {
      service,
      environment: env,
    },

    serializers: { ...loggerSerializers, msg: sanitizer.sanitizeText },
    hooks: {
      logMethod(args, method) {
        const value: unknown = args[0];
        if (typeof value === 'object' && value !== null) {
          let hasError: boolean;
          try {
            hasError =
              value instanceof Error || 'err' in value || 'error' in value;
          } catch {
            // Pino itself checks instanceof before invoking serializers.
            method.call(this, { err: value }, 'Ошибка приложения');
            return;
          }
          if (hasError && typeof args[1] !== 'string') {
            method.call(this, value, 'Ошибка приложения');
            return;
          }
        }

        method.apply(this, args);
      },
    },

    redact,

    transport:
      env === 'development' && !destination
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              singleLine: true,
              customLevels: 'debug:20,log:30,error:50',
            },
          }
        : undefined,
  };

  const logger = pino(options, destination);
  // oxlint-disable-next-line typescript/unbound-method -- Bound to the calling logger below.
  const createChild = logger.child;
  // Pino serializes child bindings once, before formatters.log can see them.
  // Child loggers inherit this method from their parent.
  logger.child = function (this: Logger, bindings, childOptions) {
    const safeBindings = { ...sanitizer.log(bindings) };
    // Pino calls hasOwnProperty on the bindings object directly.
    Object.defineProperty(safeBindings, 'hasOwnProperty', {
      value(this: object, key: PropertyKey) {
        return Object.hasOwn(this, key);
      },
      enumerable: false,
    });
    return createChild.bind(this)(safeBindings, childOptions);
  };

  return {
    pinoHttp: {
      logger,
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
