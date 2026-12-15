import { type FactoryProvider } from '@nestjs/common';
import { Bot } from 'grammy';
import { TelegramConfig } from '../config/telegram.core.config';
import { TelegramBotController } from '../../modules/tg/app/telegram-bot.controller';

export const telegramBotProvider: FactoryProvider<Bot> = {
  provide: Bot,
  inject: [TelegramConfig, TelegramBotController],

  useFactory: async (
    config: TelegramConfig,
    telegramBotController: TelegramBotController,
  ) => {
    const token = config.telegram_bot_token;
    const bot = new Bot(token);

    telegramBotController.register(bot);

    await bot.init();
    return bot;
  },
};
