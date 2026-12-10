import { Test, TestingModule } from '@nestjs/testing';
import { Bot } from 'grammy';
import { TelegramConfig } from './common/config/telegram.core.config';
import { TelegramController } from './modules/tg/app/telegram.controller';
import { TELEGRAM_USER_REGISTRATION } from './modules/tg/application/interfaces/telegram-user-registration.interface';
import { TelegramService } from './modules/tg/application/telegram.service';
import { SavePhotoStorage } from './modules/tg/infrastructure/saveReceiptPhoto';

describe('TelegramController', () => {
  let telegramController: TelegramController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [TelegramController],
      providers: [
        TelegramService,
        { provide: Bot, useValue: {} },
        { provide: TelegramConfig, useValue: {} },
        { provide: SavePhotoStorage, useValue: {} },
        {
          provide: TELEGRAM_USER_REGISTRATION,
          useValue: { register: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    telegramController = app.get<TelegramController>(TelegramController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(telegramController.getHello()).toBe('Hello World!');
    });
  });
});
