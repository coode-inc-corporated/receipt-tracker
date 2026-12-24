import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { loggerSetup } from './settings/logger.setup';
import { shutdownHooksSetup } from './settings/shutdown-hooks.setup';
import { validationSetup } from './settings/validation.setup';

export function initSetup(app: NestFastifyApplication): void {
  loggerSetup(app);
  shutdownHooksSetup(app);
  validationSetup(app);
}
