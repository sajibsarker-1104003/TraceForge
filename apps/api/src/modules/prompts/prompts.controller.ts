import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PromptsService } from './prompts.service';
import { CreatePromptVersionDto } from './dto/prompt.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Prompts')
@Controller('prompts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PromptsController {
  constructor(private prompts: PromptsService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new prompt version' })
  create(@Body() dto: CreatePromptVersionDto) {
    return this.prompts.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List prompt versions' })
  list(@Query('name') name?: string) {
    return this.prompts.list(name);
  }

  @Get('compare/:name')
  @ApiOperation({ summary: 'Compare all versions of a named prompt + usage stats' })
  compare(@Param('name') name: string) {
    return this.prompts.compare(name);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a prompt version' })
  get(@Param('id') id: string) {
    return this.prompts.get(id);
  }
}
