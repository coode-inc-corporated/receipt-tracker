import { Module } from '@nestjs/common';
import { CoreModule } from './common/core.module';
import { configModuleTelegram } from './config-dynamic-module';
import { TelegramModule } from './modules/tg/telegram.module';
import { loggerModule } from './logger-dynamic-module';

@Module({
  imports: [configModuleTelegram, loggerModule, CoreModule, TelegramModule],
})
export class AppModule {}
