export type MessageRole = 'user' | 'assistant';

export interface ChatResponse {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messages?: MessageResponse[];
}

export interface MessageResponse {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
}

export interface StreamEvent {
  type: 'token' | 'done' | 'error' | 'heartbeat';
  data?: string;
  error?: string;
}

