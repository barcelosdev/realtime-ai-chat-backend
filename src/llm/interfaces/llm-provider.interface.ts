import { MessageRole } from '../../types';

export interface ChatMessage {
  role: MessageRole;
  content: string;
}

export interface LLMProvider {
  stream(
    messages: ChatMessage[],
    onToken: (token: string) => void,
    onError?: (error: Error) => void,
    onCancel?: () => void,
  ): Promise<void>;
}

