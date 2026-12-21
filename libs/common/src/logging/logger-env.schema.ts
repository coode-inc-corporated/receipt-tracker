import { z } from 'zod';

export const loggerEnvSchema = z.object({
  LOG_LEVEL: z.enum(['log', 'debug', 'error']).optional(),
});
