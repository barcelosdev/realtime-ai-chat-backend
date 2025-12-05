import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { createChatSchema, CreateChatDto } from './dto/create-chat.dto';
import { updateChatSchema, UpdateChatDto } from './dto/update-chat.dto';

@Controller('chats')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Request() req: any, @Body() body: unknown) {
    const dto = createChatSchema.parse(body);
    return this.chatService.create(req.user.sub, dto);
  }

  @Get()
  async findAll(@Request() req: any) {
    return this.chatService.findAll(req.user.sub);
  }

  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.chatService.findOne(req.user.sub, id);
  }

  @Patch(':id')
  async update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto = updateChatSchema.parse(body);
    return this.chatService.update(req.user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Request() req: any, @Param('id') id: string) {
    await this.chatService.remove(req.user.sub, id);
  }
}

