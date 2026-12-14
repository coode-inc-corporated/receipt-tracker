export const TELEGRAM_USER_REGISTRATION = Symbol('TELEGRAM_USER_REGISTRATION');

export interface TelegramUserRegistration {
  register(telegramUserId: string): Promise<void>;
}
