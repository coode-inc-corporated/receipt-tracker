import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { PinoLogger } from 'nestjs-pino';

export function getHttpLogLevel(
  statusCode: number,
  error?: unknown,
): 'debug' | 'info' | 'error' {
  if (error || statusCode >= 500) {
    return 'error';
  }

  return statusCode >= 400 ? 'info' : 'debug';
}

export function httpLoggingSetup(app: NestFastifyApplication): void {
  const fastify = app.getHttpAdapter().getInstance();

  fastify.addHook('onSend', (request, reply, payload, done) => {
    reply.header('X-Request-ID', request.id);
    done(null, payload);
  });

  fastify.addHook('onResponse', (request, reply, done) => {
    // Early responses (for example CORS preflight) can bypass pino-http.
    // If the middleware was reached, it already writes the HTTP summary.
    if (!request.raw.allLogs?.length) {
      const level = getHttpLogLevel(reply.statusCode);
      PinoLogger.root?.[level](
        {
          requestId: request.id,
          req: {
            id: request.id,
            method: request.method,
            url: request.url,
          },
          res: { statusCode: reply.statusCode },
          responseTime: reply.elapsedTime,
        },
        level === 'error' ? 'request errored' : 'request completed',
      );
    }

    done();
  });
}
