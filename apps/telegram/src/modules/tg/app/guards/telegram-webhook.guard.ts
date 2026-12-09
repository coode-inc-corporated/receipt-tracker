import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { IncomingHttpHeaders } from 'node:http';
import { TelegramConfig } from '../../../../common/config/telegram.core.config';

@Injectable()
export class TelegramWebhookGuard implements CanActivate {
  constructor(private readonly config: TelegramConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const { headers } = context
      .switchToHttp()
      .getRequest<{ headers: IncomingHttpHeaders }>();

    const secret = headers['x-telegram-bot-api-secret-token'];

    if (secret !== this.config.webhookSecret) {
      throw new UnauthorizedException();
    }

    return true;
  }
}
