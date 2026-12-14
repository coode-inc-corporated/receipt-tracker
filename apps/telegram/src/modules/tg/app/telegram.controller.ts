import {
  Controller,
  Get,
  HttpCode,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { TelegramService } from '../application/telegram.service';
import { TelegramWebhookGuard } from './guards/telegram-webhook.guard';
import { telegramUpdateSchema } from './contracts/dto/telegram-update.dto';

@Controller()
export class TelegramController {
  constructor(
    private readonly telegramService: TelegramService,
    private readonly bot: Bot,
  ) {}

  @Get()
  getHello(): string {
    return this.telegramService.getHello();
  }

  @Post('/telegram/webhook')
  @UseGuards(TelegramWebhookGuard)
  @HttpCode(200)
  async handleWebhook(
    @Body({ schema: telegramUpdateSchema }) update: Update,
  ): Promise<void> {
    await this.bot.handleUpdate(update);
  }
}
