import { Inject, Injectable } from '@nestjs/common';
import { SavePhotoStorage } from '../infrastructure/saveReceiptPhoto';
import {
  TELEGRAM_USER_REGISTRATION,
  type TelegramUserRegistration,
} from './interfaces/telegram-user-registration.interface';

@Injectable()
export class TelegramService {
  constructor(
    @Inject(TELEGRAM_USER_REGISTRATION)
    private readonly userRegistration: TelegramUserRegistration,
    private readonly savePhotoStorage: SavePhotoStorage,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async saveReceiptPhoto(filePath: string): Promise<void> {
    await this.savePhotoStorage.save(filePath);
  }

  async registerUser(telegramUserId: string): Promise<void> {
    return this.userRegistration.register(telegramUserId);
  }
}
