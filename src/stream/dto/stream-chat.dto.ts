import { z } from 'zod';

export const streamChatSchema = z.object({
  chatId: z.string().uuid('Invalid chat ID'),
  message: z.string().min(1, 'Message cannot be empty'),
  model: z.string().default('gpt-3.5-turbo'),
});

export type StreamChatDto = z.infer<typeof streamChatSchema>;

