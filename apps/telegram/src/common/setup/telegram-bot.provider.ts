import { type FactoryProvider } from '@nestjs/common';
import { Bot } from 'grammy';
import { TelegramConfig } from '../config/telegram.core.config';
import { PhotoHandler } from '../../modules/tg/app/handlers/photo.handler';
import { StartHandler } from '../../modules/tg/app/handlers/start.handler';

export const telegramBotProvider: FactoryProvider<Bot> = {
  provide: Bot,
  inject: [TelegramConfig, PhotoHandler, StartHandler],

  useFactory: async (
    config: TelegramConfig,
    photoHandler: PhotoHandler,
    startHandler: StartHandler,
  ) => {
    const token = config.telegram_bot_token;
    const bot = new Bot(token);

    startHandler.register(bot);
    photoHandler.register(bot);

    await bot.init(); //первый запрос бота к Telegram - getMe
    return bot;
  },
};
