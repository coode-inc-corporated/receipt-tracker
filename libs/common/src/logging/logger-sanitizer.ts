import type { ConfigService } from '@nestjs/config';
import { loggerSerializers } from './logger-serializers';

const REDACTED = '[REDACTED]';

const SECRET_KEYS = [
  'DB_PASSWORD',
  'POSTGRES_PASSWORD',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_WEBHOOK_SECRET',
];

const privateFields = [
  ...SECRET_KEYS,
  'password',
  'token',
  'botToken',
  'telegram_bot_token',
  'webhookSecret',
  'secret',
  'apiKey',
  'accessToken',
  'refreshToken',
  'clientSecret',
  'authorization',
  'cookie',
  'set-cookie',
  'x-telegram-bot-api-secret-token',
  'headers',
  'rawHeaders',
  'body',
  'rawBody',
  'update',
  'photo',
  'filePath',
  'fileId',
  'fileUniqueId',
  'telegramUserId',
  'telegramId',
  'userId',
  'chatId',
  'firstName',
  'lastName',
  'username',
  'phoneNumber',
  'phone',
  'email',
  'receipt',
  'stack',
  'parameters',
  'driverError',
  'detail',
  'cause',
];

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[-_]/g, '');
}

const sensitiveFields = new Set(privateFields.map(normalizeKey));
export const redact = {
  // Child bindings bypass formatters.log. Check their fields in one pass.
  paths: [...privateFields.map((key) => `["${key}"]`), '*.*'],
  censor(value: unknown, path: string[]) {
    const key = path.at(-1);
    return typeof key === 'string' && sensitiveFields.has(normalizeKey(key))
      ? REDACTED
      : value;
  },
};

const reserved = new Set(['level', 'time', 'service', 'environment']);
const knownKeys = new Set([
  'context',
  'responseTime',
  'event',
  'query',
  'durationMs',
  'sqlState',
]);

export function createLogSanitizer(config: ConfigService) {
  const secrets = new Set<string>();
  for (const key of SECRET_KEYS) {
    const value = config.get<string>(key);
    if (typeof value === 'string' && value.length > 0) {
      secrets.add(value);
      try {
        secrets.add(encodeURIComponent(value));
        secrets.add(new URLSearchParams({ value }).toString().slice(6));
      } catch {
        // The original value is still covered if URL encoding is unavailable.
      }
    }
  }
  const secretValues = [...secrets].sort((a, b) => b.length - a.length);

  function sanitizeText(value: unknown): string {
    if (typeof value !== 'string') return REDACTED;
    if (value === REDACTED) {
      return value;
    }

    let result = value
      .replace(/\b(?:https?|postgres(?:ql)?):\/\/[^\s<>"']+/gi, REDACTED)
      .replace(/\/[^\s]*/g, (path) => {
        const index = path.search(/[?#]/);
        return index < 0 ? path : path.slice(0, index) + '?' + REDACTED;
      })
      .replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, REDACTED)
      .replace(/\b\d{5,}:[A-Za-z0-9_-]{20,}\b/g, REDACTED);

    for (const secret of secretValues) {
      if (result.includes(secret)) {
        result = result.replaceAll(secret, REDACTED);
      }
    }

    return result;
  }

  function sanitizeValue(value: unknown, depth = 0): unknown {
    if (typeof value === 'string') return sanitizeText(value);
    if (typeof value === 'function') return REDACTED;
    if (typeof value !== 'object' || value === null) return value;
    if (depth >= 10) return REDACTED;
    if (value instanceof Error) return loggerSerializers.err(value);
    if (Array.isArray(value)) {
      return value.map((item: unknown) => sanitizeValue(item, depth + 1));
    }
    return sanitizeFields(value as Record<string, unknown>, depth + 1);
  }

  function sanitizeFields(fields: Record<string, unknown>, depth = 0) {
    const result: Record<string, unknown> = Object.create(null);
    for (const key of Object.keys(fields)) {
      if (depth === 0 && reserved.has(key)) continue;
      // Let Pino serialize raw HTTP objects, validated IDs and errors directly.
      if (depth === 0 && Object.hasOwn(loggerSerializers, key)) {
        result[key] = fields[key];
        continue;
      }
      if (!knownKeys.has(key) && sanitizeText(key) !== key) continue;
      if (sensitiveFields.has(normalizeKey(key))) {
        result[key] = REDACTED;
        continue;
      }
      result[key] = sanitizeValue(fields[key], depth);
    }
    return result;
  }

  function log(fields: Record<string, unknown>) {
    try {
      return sanitizeFields(fields);
    } catch {
      return { data: REDACTED };
    }
  }

  return { log, sanitizeText };
}
