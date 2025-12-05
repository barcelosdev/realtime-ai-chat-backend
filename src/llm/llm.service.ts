import { Injectable } from '@nestjs/common';
import { LLMProvider, ChatMessage } from './interfaces/llm-provider.interface';
import { OpenAIProvider } from './providers/openai.provider';
import { MockProvider } from './providers/mock.provider';

@Injectable()
export class LLMService {
  private providers: Map<string, LLMProvider>;

  constructor(
    private openaiProvider: OpenAIProvider,
    private mockProvider: MockProvider,
  ) {
    this.providers = new Map();
    this.providers.set('openai', openaiProvider);
    this.providers.set('gpt-3.5-turbo', openaiProvider);
    this.providers.set('gpt-4', openaiProvider);
    this.providers.set('mock', mockProvider);
  }

  getProvider(model: string): LLMProvider {
    const provider = this.providers.get(model.toLowerCase());
    if (!provider) {
      // Default to OpenAI if model not found
      return this.openaiProvider;
    }
    return provider;
  }

  async stream(
    model: string,
    messages: ChatMessage[],
    onToken: (token: string) => void,
    onError?: (error: Error) => void,
    onCancel?: () => void,
  ): Promise<void> {
    const provider = this.getProvider(model);
    return provider.stream(messages, onToken, onError, onCancel);
  }
}

