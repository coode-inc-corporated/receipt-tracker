import { Injectable } from '@nestjs/common';
import { SavePhotoStorage } from '../infrastructure/saveReceiptPhoto';

@Injectable()
export class TelegramService {
  constructor(private readonly savePhotoStorage: SavePhotoStorage) {}

  getHello(): string {
    return 'Hello World!';
  }

  async saveReceiptPhoto(filePath: string): Promise<void> {
    await this.savePhotoStorage.save(filePath);
  }
}
