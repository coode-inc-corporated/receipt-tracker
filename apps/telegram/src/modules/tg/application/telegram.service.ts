import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Bot } from 'grammy';
import { TelegramConfig } from '../../../common/config/telegram.core.config';
import { TelegramWebhookHeadersDto } from '../app/dto/telegram-webhook-headers.dto';
import { Update } from 'grammy/types';

@Injectable()
export class TelegramService {
  constructor(
    private readonly bot: Bot,
    private readonly config: TelegramConfig,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async handleWebhook(
    headers: TelegramWebhookHeadersDto,
    update: Update,
  ): Promise<void> {
    const secret = headers['x-telegram-bot-api-secret-token'];

    if (secret !== this.config.webhookSecret) {
      throw new UnauthorizedException();
    }

    await this.bot.handleUpdate(update);
  }
}
