import { z } from 'zod';
import { levelNames } from './logger-levels';

export const loggerEnvSchema = z.object({
  LOG_LEVEL: z.enum(levelNames).optional(),
});
