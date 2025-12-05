import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { StreamModule } from './stream/stream.module';
import { LLMModule } from './llm/llm.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { LoggerMiddleware } from './middlewares/logger.middleware';
import { AppController } from './app.controller';

@Module({
  imports: [
    AuthModule,
    ChatModule,
    StreamModule,
    LLMModule,
    RateLimitModule,
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}

