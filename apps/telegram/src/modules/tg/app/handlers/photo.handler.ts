import type { Bot } from 'grammy';
import { TelegramService } from '../../application/telegram.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PhotoHandler {
  constructor(private readonly telegramService: TelegramService) {}

  register(bot: Bot): void {
    bot.on('message:photo', async (ctx) => {
      const file = await ctx.getFile();

      if (!file.file_path) {
        await ctx.reply('Не удалось получить файл. Отправь фото ещё раз.');
        return;
      }

      const filePath = file.file_path;
      console.log('Путь к фото в Telegram:', file.file_path);

      await this.telegramService.saveReceiptPhoto(filePath);
      await ctx.reply('Вижу фото.');
    });
  }
}
