import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { getEnv } from '../../config/env.config';
import { LLMProvider, ChatMessage } from '../interfaces/llm-provider.interface';

@Injectable()
export class OpenAIProvider implements LLMProvider {
  private client: OpenAI;

  constructor() {
    const env = getEnv();
    this.client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
    });
  }

  async stream(
    messages: ChatMessage[],
    onToken: (token: string) => void,
    onError?: (error: Error) => void,
    onCancel?: () => void,
  ): Promise<void> {
    try {
      const stream = await this.client.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: messages.map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        })),
        stream: true,
      });

      for await (const chunk of stream) {
        if (onCancel && (global as any).__streamCancelled !== undefined) {
          onCancel();
          break;
        }

        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          onToken(content);
        }
      }
    } catch (error) {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      } else {
        throw error;
      }
    }
  }
}

