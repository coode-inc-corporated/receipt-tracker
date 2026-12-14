import { Injectable } from '@nestjs/common';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { extname, join } from 'node:path';
import { TelegramConfig } from '../../../common/config/telegram.core.config';
import { TELEGRAM_FILE_API_URL } from './telegram.constants';

@Injectable()
export class SavePhotoStorage {
  constructor(private readonly config: TelegramConfig) {}

  async save(filePath: string): Promise<void> {
    const token = this.config.telegram_bot_token;
    const response = await fetch(`${TELEGRAM_FILE_API_URL}${token}/${filePath}`);

    if (!response.ok) {
      throw new Error(`Не удалось скачать фото: HTTP ${response.status}`);
    }

    const photo = Buffer.from(await response.arrayBuffer());
    const directory = join(homedir(), '.receipt-tracker', 'receipts');
    await mkdir(directory, { recursive: true });

    const extension = extname(filePath) || '.jpg';
    const destination = join(directory, `${randomUUID()}${extension}`);
    const temporaryPath = `${destination}.part`;

    try {
      await writeFile(temporaryPath, photo);
      await rename(temporaryPath, destination);
    } finally {
      await rm(temporaryPath, { force: true });
    }
  }
}
