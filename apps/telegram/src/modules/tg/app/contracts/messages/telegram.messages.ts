import type {
  StartResult,
  SaveReceiptPhotoResult,
} from '../../../application/contracts/telegram-result.types';

export const START_MESSAGES = {
  success: 'Привет! Я Расходомер.',
  error: 'Не удалось завершить регистрацию. Попробуй /start позже.',
} as const satisfies Record<Exclude<StartResult, 'ignored'>, string>;

export const PHOTO_MESSAGES = {
  success: 'Вижу фото.',
  fileNotFound: 'Не удалось получить файл. Отправь фото ещё раз.',
} as const satisfies Record<SaveReceiptPhotoResult, string>;
