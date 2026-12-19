import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { Bot } from 'grammy';
import { TelegramConfig } from './common/config/telegram.core.config';
import { TelegramController } from './modules/tg/app/telegram.controller';
import { TELEGRAM_USER_REGISTRATION } from './modules/tg/application/contracts/telegram-user-registration.interface';
import { TelegramService } from './modules/tg/application/telegram.service';
import { SavePhotoStorage } from './modules/tg/infrastructure/saveReceiptPhoto';

describe('TelegramController', () => {
  let telegramController: TelegramController;

  let moduleRef: TestingModule;

  afterEach(async () => {
    await moduleRef?.close();
  });

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      controllers: [TelegramController],
      providers: [
        TelegramService,
        { provide: Bot, useValue: {} },
        { provide: TelegramConfig, useValue: {} },
        { provide: SavePhotoStorage, useValue: {} },
        {
          provide: TELEGRAM_USER_REGISTRATION,
          useValue: { register: vi.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    telegramController = moduleRef.get<TelegramController>(TelegramController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(telegramController.getHello()).toBe('Hello World!');
    });
  });
});
