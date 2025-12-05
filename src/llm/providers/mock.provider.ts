import { Injectable } from '@nestjs/common';
import { LLMProvider, ChatMessage } from '../interfaces/llm-provider.interface';

@Injectable()
export class MockProvider implements LLMProvider {
  async stream(
    messages: ChatMessage[],
    onToken: (token: string) => void,
    onError?: (error: Error) => void,
    onCancel?: () => void,
  ): Promise<void> {
    const mockResponse = `This is a mock response to your message: "${messages[messages.length - 1]?.content || ''}". `;
    const tokens = mockResponse.split(' ');

    for (let i = 0; i < tokens.length; i++) {
      if (onCancel && (global as any).__streamCancelled !== undefined) {
        onCancel();
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 50)); // Simulate streaming delay
      onToken(tokens[i] + (i < tokens.length - 1 ? ' ' : ''));
    }
  }
}

