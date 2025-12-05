import { Module } from '@nestjs/common';
import { LLMService } from './llm.service';
import { OpenAIProvider } from './providers/openai.provider';
import { MockProvider } from './providers/mock.provider';

@Module({
  providers: [LLMService, OpenAIProvider, MockProvider],
  exports: [LLMService],
})
export class LLMModule {}

