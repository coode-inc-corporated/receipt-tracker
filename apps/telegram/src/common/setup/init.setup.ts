import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { shutdownHooksSetup } from './settings/shutdown-hooks.setup';
import { validationSetup } from './settings/validation.setup';

export function initSetup(app: NestFastifyApplication): void {
  shutdownHooksSetup(app);
  validationSetup(app);
}
