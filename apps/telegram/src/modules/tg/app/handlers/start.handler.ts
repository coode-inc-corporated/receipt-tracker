import { Bot } from 'grammy';
import { TelegramService } from '../../application/telegram.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class StartHandler {
  constructor(private readonly telegramService: TelegramService) {}

  register(bot: Bot): void {
    bot.command('start', async (ctx) => {
      if (ctx.chat?.type !== 'private' || !ctx.from) {
        return;
      }

      try {
        await this.telegramService.registerUser(String(ctx.from.id));
      } catch {
        await ctx.reply(
          'Не удалось завершить регистрацию. Попробуй /start позже.',
        );
        return;
      }

      await ctx.reply('Привет! Я Расходомер.');
    });
  }
}
