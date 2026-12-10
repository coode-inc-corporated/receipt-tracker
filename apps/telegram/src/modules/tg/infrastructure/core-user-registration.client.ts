import { Inject, Injectable } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import type { TelegramUserRegistration } from '../application/interfaces/telegram-user-registration.interface';

export const CORE_TCP_CLIENT = 'CORE_TCP_CLIENT';

@Injectable()
export class CoreUserRegistrationClient implements TelegramUserRegistration {
  constructor(@Inject(CORE_TCP_CLIENT) private readonly client: ClientProxy) {}

  async register(telegramUserId: string): Promise<void> {
    const response = await firstValueFrom(
      this.client
        .send<{ ok: boolean } | null, { telegramUserId: string }>(
          'users.telegram.register',
          { telegramUserId },
        )
        .pipe(timeout({ first: 5_000 })),
    );

    if (response?.ok !== true) {
      throw new Error('Core не подтвердил регистрацию пользователя');
    }
  }
}
