import { Injectable } from '@nestjs/common';
import { TelegramService } from '../application/telegram.service';
import { Bot, Context } from 'grammy';
import {
  PHOTO_MESSAGES,
  START_MESSAGES,
} from './contracts/messages/telegram.messages';

@Injectable()
export class TelegramBotController {
  constructor(private readonly telegramService: TelegramService) {}

  register(bot: Bot): void {
    bot.command('start', (ctx) => this.start(ctx));
    bot.on('message:photo', (ctx) => this.photo(ctx));
  }

  async start(ctx: Context): Promise<void> {
    const result = await this.telegramService.start(
      ctx.from?.id,
      ctx.chat?.type,
    );

    if (result !== 'ignored') {
      await ctx.reply(START_MESSAGES[result]);
    }
  }

  async photo(ctx: Context): Promise<void> {
    const file = await ctx.getFile();

    const result = await this.telegramService.saveReceiptPhoto(file.file_path);

    await ctx.reply(PHOTO_MESSAGES[result]);
  }
}
