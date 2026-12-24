import { z } from 'zod';
import { loggerEnvSchema } from '@app/common';

export const envSchema = z.object({
  ...loggerEnvSchema.shape,

  HOST: z.string().trim().min(1).default('localhost'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z
    .enum(['development', 'test', 'staging', 'production'])
    .default('development'),

  TELEGRAM_BOT_TOKEN: z.string().trim().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().regex(/^[A-Za-z0-9_-]{1,256}$/),

  CORE_TCP_HOST: z.string().trim().min(1).default('127.0.0.1'),
  CORE_TCP_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});
