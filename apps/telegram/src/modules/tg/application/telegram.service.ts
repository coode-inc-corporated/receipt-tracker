import { Inject, Injectable, Logger } from '@nestjs/common';
import { SavePhotoStorage } from '../infrastructure/saveReceiptPhoto';
import {
  TELEGRAM_USER_REGISTRATION,
  type TelegramUserRegistration,
} from './contracts/telegram-user-registration.interface';
import {
  SaveReceiptPhotoResult,
  StartResult,
} from './contracts/telegram-result.types';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    @Inject(TELEGRAM_USER_REGISTRATION)
    private readonly userRegistration: TelegramUserRegistration,
    private readonly savePhotoStorage: SavePhotoStorage,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async start(
    telegramUserId?: number,
    chatType?: string,
  ): Promise<StartResult> {
    if (chatType !== 'private' || telegramUserId === undefined) {
      return 'ignored';
    }

    try {
      await this.userRegistration.register(String(telegramUserId));
      return 'success';
    } catch (error: unknown) {
      this.logger.error(
        'Не удалось зарегистрировать пользователя в Core',
        error instanceof Error ? error.stack : String(error),
      );

      return 'error';
    }
  }

  async saveReceiptPhoto(filePath?: string): Promise<SaveReceiptPhotoResult> {
    if (!filePath) {
      return 'fileNotFound';
    }

    await this.savePhotoStorage.save(filePath);
    return 'success';
  }
}
