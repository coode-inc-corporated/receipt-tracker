import z from 'zod';

export const telegramUpdateSchema = z.looseObject({
  update_id: z.number().int(),
});
