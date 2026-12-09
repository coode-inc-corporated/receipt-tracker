import { type FactoryProvider } from '@nestjs/common';
import { Bot } from 'grammy';
import { TelegramConfig } from '../config/telegram.core.config';
import { registerStartHandler } from '../../modules/tg/app/handlers/start.handler';
import { PhotoHandler } from '../../modules/tg/app/handlers/photo.handler';

export const telegramBotProvider: FactoryProvider<Bot> = {
  provide: Bot,
  inject: [TelegramConfig, PhotoHandler],

  useFactory: async (config: TelegramConfig, photoHandler: PhotoHandler) => {
    const token = config.telegram_bot_token;
    const bot = new Bot(token);

    registerStartHandler(bot);
    photoHandler.register(bot);

    await bot.init(); //первый запрос бота к Telegram - getMe
    return bot;
  },
};
