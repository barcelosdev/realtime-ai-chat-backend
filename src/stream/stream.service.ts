import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Response } from 'express';
import { prisma } from '../prisma/client';
import { LLMService } from '../llm/llm.service';
import { ChatMessage } from '../llm/interfaces/llm-provider.interface';
import { sanitizeInput } from '../utils/sanitize.util';

@Injectable()
export class StreamService {
  constructor(private llmService: LLMService) {}

  async streamChat(
    userId: string,
    chatId: string,
    message: string,
    model: string,
    res: Response,
  ): Promise<void> {
    // Verify chat ownership
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    if (chat.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    // Sanitize user message
    const sanitizedMessage = sanitizeInput(message);

    // Save user message
    await prisma.message.create({
      data: {
        chatId,
        role: 'user',
        content: sanitizedMessage,
      },
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    // Build conversation history
    const conversationHistory: ChatMessage[] = chat.messages.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));

    // Add current user message
    conversationHistory.push({
      role: 'user',
      content: sanitizedMessage,
    });

    let assistantContent = '';
    let isCancelled = false;
    const cancellationToken = Symbol('cancellation-token');

    // Handle client disconnect
    res.on('close', () => {
      isCancelled = true;
      (global as any).__streamCancelled = cancellationToken;
    });

    // Heartbeat interval
    const heartbeatInterval = setInterval(() => {
      if (!isCancelled && !res.closed) {
        res.write(`event: heartbeat\ndata: ${JSON.stringify({ timestamp: Date.now() })}\n\n`);
      } else {
        clearInterval(heartbeatInterval);
      }
    }, 30000); // Every 30 seconds

    try {
      // Stream LLM response
      await this.llmService.stream(
        model,
        conversationHistory,
        (token: string) => {
          if (!isCancelled && !res.closed) {
            assistantContent += token;
            res.write(`data: ${JSON.stringify({ token })}\n\n`);
          }
        },
        (error: Error) => {
          clearInterval(heartbeatInterval);
          if (!res.closed) {
            res.write(
              `event: error\ndata: ${JSON.stringify({ error: error.message })}\n\n`,
            );
            res.end();
          }
        },
        () => {
          isCancelled = true;
          clearInterval(heartbeatInterval);
        },
      );

      // Save assistant message
      if (!isCancelled && assistantContent) {
        await prisma.message.create({
          data: {
            chatId,
            role: 'assistant',
            content: assistantContent,
          },
        });

        // Update chat updatedAt
        await prisma.chat.update({
          where: { id: chatId },
          data: { updatedAt: new Date() },
        });

        // Send done event
        if (!res.closed) {
          res.write(`event: done\ndata: ${JSON.stringify({ message: 'Stream completed' })}\n\n`);
        }
      }
    } catch (error) {
      clearInterval(heartbeatInterval);
      if (!res.closed) {
        res.write(
          `event: error\ndata: ${JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' })}\n\n`,
        );
        res.end();
      }
    } finally {
      clearInterval(heartbeatInterval);
      if ((global as any).__streamCancelled === cancellationToken) {
        (global as any).__streamCancelled = undefined;
      }
      if (!res.closed) {
        res.end();
      }
    }
  }
}

