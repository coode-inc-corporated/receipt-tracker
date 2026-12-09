import { configModuleTelegram } from './common/config/config-dynamic-module';
import { Module } from '@nestjs/common';
import { TelegramController } from './modules/tg/app/telegram.controller';
import { TelegramService } from './modules/tg/application/telegram.service';
import { CoreModule } from './common/core.module';
import { telegramBotProvider } from './common/setup/telegram-bot.provider';
import { PhotoHandler } from './modules/tg/app/handlers/photo.handler';
import { SavePhotoStorage } from './modules/tg/infrastructure/saveReceiptPhoto';

@Module({
  imports: [configModuleTelegram, CoreModule],

  controllers: [TelegramController],
  providers: [TelegramService, telegramBotProvider, PhotoHandler, SavePhotoStorage],
})
export class TelegramModule {}
