import { z } from 'zod';

export const updateChatSchema = z.object({
  title: z.string().min(1).max(200),
});

export type UpdateChatDto = z.infer<typeof updateChatSchema>;

