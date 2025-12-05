import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Response } from 'express';
import { StreamService } from './stream.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { streamChatSchema, StreamChatDto } from './dto/stream-chat.dto';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class StreamController {
  constructor(private readonly streamService: StreamService) {}

  @Post('stream')
  async stream(
    @Request() req: any,
    @Body() body: unknown,
    @Res() res: Response,
  ): Promise<void> {
    const dto = streamChatSchema.parse(body);
    await this.streamService.streamChat(
      req.user.sub,
      dto.chatId,
      dto.message,
      dto.model,
      res,
    );
  }
}

