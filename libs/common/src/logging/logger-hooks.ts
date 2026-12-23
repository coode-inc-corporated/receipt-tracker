import type { LoggerOptions } from 'pino';

export const loggerHooks: LoggerOptions['hooks'] = {
  logMethod(args, method) {
    const value: unknown = args[0];
    if (typeof value === 'object' && value !== null) {
      let hasError: boolean;
      try {
        hasError = value instanceof Error || 'err' in value || 'error' in value;
      } catch {
        // Pino itself checks instanceof before invoking serializers.
        method.call(this, { err: value }, 'Ошибка приложения');
        return;
      }
      if (hasError && typeof args[1] !== 'string') {
        method.call(this, value, 'Ошибка приложения');
        return;
      }
    }

    method.apply(this, args);
  },
};
