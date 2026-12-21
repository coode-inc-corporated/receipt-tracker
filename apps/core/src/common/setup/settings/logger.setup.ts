import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';
import { httpLoggingSetup } from '@app/common';

export function loggerSetup(app: NestFastifyApplication): void {
  app.useLogger(app.get(Logger));
  httpLoggingSetup(app);
}
