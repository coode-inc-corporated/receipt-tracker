import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { Logger } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { Bot, Context } from 'grammy';
import type { Update } from 'grammy/types';
import { TELEGRAM_USER_REGISTRATION } from '../application/contracts/telegram-user-registration.interface';
import { TelegramService } from '../application/telegram.service';
import { SavePhotoStorage } from '../infrastructure/saveReceiptPhoto';
import { TelegramBotController } from './telegram-bot.controller';

const sender = { id: 123456789, is_bot: false, first_name: 'Анна' };
const privateChat = {
  id: sender.id,
  type: 'private',
  first_name: sender.first_name,
} as const;

function startUpdate(chat: NonNullable<Update['message']>['chat']): Update {
  return {
    update_id: 1,
    message: {
      message_id: 1,
      date: 1,
      from: sender,
      chat,
      text: '/start',
      entities: [{ type: 'bot_command', offset: 0, length: 6 }],
    },
  };
}

describe('TelegramBotController /start', () => {
  let app: TestingModule;
  let bot: Bot;
  let reply: MockInstance<Context['reply']>;
  const registerUser = vi.fn<(id: string) => Promise<void>>();

  beforeEach(async () => {
    registerUser.mockReset().mockResolvedValue(undefined);
    app = await Test.createTestingModule({
      providers: [
        TelegramBotController,
        TelegramService,
        { provide: SavePhotoStorage, useValue: {} },
        {
          provide: TELEGRAM_USER_REGISTRATION,
          useValue: { register: registerUser },
        },
      ],
    }).compile();

    bot = new Bot('123:test-token', {
      botInfo: {
        id: 123,
        is_bot: true,
        first_name: 'Расходомер',
        username: 'receipt_tracker_test_bot',
        can_join_groups: true,
        can_read_all_group_messages: false,
        supports_guest_queries: false,
        supports_inline_queries: false,
        needs_inline_query_location: false,
        can_connect_to_business: false,
        has_main_web_app: false,
        has_topics_enabled: false,
        allows_users_to_create_topics: false,
        has_topic_sidebar: false,
        can_manage_bots: false,
        supports_join_request_queries: false,
      },
    });
    reply = vi.spyOn(Context.prototype, 'reply').mockResolvedValue({
      message_id: 2,
      date: 1,
      chat: privateChat,
      text: 'Тестовый ответ',
    });
    app.get(TelegramBotController).register(bot);
  });

  afterEach(async () => {
    await app?.close();
  });

  it('registers the sender from a private chat and greets after registration', async () => {
    registerUser.mockImplementationOnce(async () => {
      await Promise.resolve();
      expect(reply).not.toHaveBeenCalled();
    });

    await bot.handleUpdate(startUpdate(privateChat));

    expect(registerUser).toHaveBeenCalledTimes(1);
    expect(registerUser).toHaveBeenCalledWith(String(sender.id));
    expect(reply).toHaveBeenCalledTimes(1);
    expect(reply).toHaveBeenCalledWith('Привет! Я Расходомер.');
  });

  it('asks the user to retry if registration fails', async () => {
    const logError = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    const error = new Error('Core unavailable');
    registerUser.mockRejectedValueOnce(error);

    await bot.handleUpdate(startUpdate(privateChat));

    expect(logError).toHaveBeenCalledWith(
      { err: error },
      'Не удалось зарегистрировать пользователя в Core',
    );
    expect(reply).toHaveBeenCalledTimes(1);
    expect(reply).toHaveBeenCalledWith(
      'Не удалось завершить регистрацию. Попробуй /start позже.',
    );
  });

  it('ignores the command in a group chat', async () => {
    await bot.handleUpdate(
      startUpdate({ id: -456, type: 'group', title: 'Группа' }),
    );

    expect(registerUser).not.toHaveBeenCalled();
    expect(reply).not.toHaveBeenCalled();
  });
});
