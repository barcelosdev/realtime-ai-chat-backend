import { z } from 'zod';

export const createChatSchema = z.object({
  title: z.string().min(1).max(200).optional().default('New Chat'),
});

export type CreateChatDto = z.infer<typeof createChatSchema>;

