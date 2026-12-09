import { Controller, Get, HttpCode, Post, Headers, Body } from '@nestjs/common';
import { TelegramService } from '../application/telegram.service';
import type { TelegramWebhookHeadersDto } from './dto/telegram-webhook-headers.dto';
import type { Update } from 'grammy/types';

@Controller()
export class TelegramController {
  constructor(private readonly telegramService: TelegramService) {}

  @Get()
  getHello(): string {
    return this.telegramService.getHello();
  }

  @Post('/telegram/webhook')
  @HttpCode(200)
  async handleWebhook(
    @Headers()
    headers: TelegramWebhookHeadersDto,
    @Body() update: Update,
  ): Promise<void> {
    await this.telegramService.handleWebhook(headers, update);
  }
}
