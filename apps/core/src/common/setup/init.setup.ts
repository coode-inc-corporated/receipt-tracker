import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { CoreConfig } from '../config/core.config';
import { loggerSetup } from './settings/logger.setup';
import { shutdownHooksSetup } from './settings/shutdown-hooks.setup';
import { swaggerSetup } from './settings/swagger.setup';
import { corsSetup } from './settings/cors.setup';
import { validationSetup } from './settings/validation.setup';

export function initSetup(app: NestFastifyApplication): void {
  loggerSetup(app);

  const coreConfig = app.get(CoreConfig);

  shutdownHooksSetup(app);
  swaggerSetup(app, coreConfig);
  corsSetup(app, coreConfig)
  validationSetup(app)

}
