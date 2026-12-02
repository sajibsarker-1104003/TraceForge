import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiSecurity,
} from '@nestjs/swagger';
import { TracesService } from './traces.service';
import { CreateTraceDto, TraceQueryDto } from './dto/trace.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiKeyGuard } from '../auth/api-key.guard';

@ApiTags('Traces')
@Controller('traces')
export class TracesController {
  constructor(private traces: TracesService) {}

  @Post()
  @UseGuards(ApiKeyGuard)
  @ApiSecurity('api-key')
  @ApiOperation({
    summary: 'Ingest a single LLM / agent trace (use X-API-Key header)',
  })
  create(@Body() dto: CreateTraceDto) {
    return this.traces.create(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List & filter traces' })
  findAll(@Query() query: TraceQueryDto) {
    return this.traces.findAll(query);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Aggregate stats (latency percentiles, cost, breakdown)' })
  stats(@Query('from') from?: string, @Query('to') to?: string) {
    return this.traces.getStats(from, to);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single trace by id or traceId' })
  findOne(@Param('id') id: string) {
    return this.traces.findOne(id);
  }
}
