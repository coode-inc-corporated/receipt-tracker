import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TelegramConfig {
  constructor(private readonly config: ConfigService) {}

  get host(): string {
    return this.config.getOrThrow<string>('HOST');
  }

  get port(): number {
    return this.config.getOrThrow<number>('PORT');
  }

  get telegram_bot_token(): string {
    return this.config.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
  }

  get webhookSecret(): string {
    return this.config.getOrThrow<string>('TELEGRAM_WEBHOOK_SECRET');
  }

  get coreTcpHost(): string {
    return this.config.getOrThrow<string>('CORE_TCP_HOST');
  }

  get coreTcpPort(): string {
    return this.config.getOrThrow<string>('CORE_TCP_PORT');
  }
}
