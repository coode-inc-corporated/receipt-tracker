import { configModuleTelegram } from './common/config/config-dynamic-module';
import { Module } from '@nestjs/common';
import { TelegramController } from './modules/tg/app/telegram.controller';
import { TelegramService } from './modules/tg/application/telegram.service';
import { CoreModule } from './common/core.module';
import { telegramBotProvider } from './common/setup/telegram-bot.provider';

@Module({
  imports: [configModuleTelegram, CoreModule],

  controllers: [TelegramController],
  providers: [TelegramService, telegramBotProvider],
})
export class TelegramModule {}
