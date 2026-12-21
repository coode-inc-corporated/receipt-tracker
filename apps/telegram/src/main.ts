import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Logger } from '@nestjs/common';
import {
  bootstrapOptions,
  getOrCreateRequestId,
  startApplication,
} from '@app/common';
import { configModuleTelegram } from './config-dynamic-module';
import { TelegramConfig } from './common/config/telegram.core.config';
import { initSetup } from './common/setup/init.setup';

async function bootstrap() {
  const logger = new Logger('Telegram');

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      requestIdHeader: false,
      genReqId: getOrCreateRequestId,
    }),
    bootstrapOptions,
  );

  const coreConfig = app.get(TelegramConfig);

  initSetup(app);

  await app.listen(coreConfig.port, coreConfig.host);
  app.flushLogs();
  logger.log(`Telegram запущен на порту ${coreConfig.port}`);
}
void startApplication('telegram', configModuleTelegram, bootstrap);
