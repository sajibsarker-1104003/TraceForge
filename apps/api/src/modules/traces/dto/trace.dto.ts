import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsObject,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum TraceStatusDto {
  success = 'success',
  error = 'error',
  timeout = 'timeout',
  cancelled = 'cancelled',
}

export class CreateTraceDto {
  @ApiProperty({ description: 'Client-generated unique id for idempotency' })
  @IsString()
  traceId: string;

  @ApiProperty()
  @IsString()
  prompt: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  completion?: string;

  @ApiProperty({ example: 'gemini-2.0-flash' })
  @IsString()
  model: string;

  @ApiProperty({ example: 'gemini' })
  @IsString()
  provider: string;

  @ApiPropertyOptional({ enum: TraceStatusDto, default: 'success' })
  @IsOptional()
  @IsEnum(TraceStatusDto)
  status?: TraceStatusDto;

  @ApiPropertyOptional({ example: 812 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  latencyMs?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  inputTokens?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  outputTokens?: number;

  @ApiPropertyOptional({ example: 0.00012 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  costUsd?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  errorMessage?: string;

  @ApiPropertyOptional({
    description: 'Array of tool calls: [{ name, arguments, result?, latencyMs? }]',
  })
  @IsOptional()
  @IsArray()
  toolCalls?: any[];

  @ApiPropertyOptional({ example: ['rag', 'production'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: 'v2-system-prompt' })
  @IsOptional()
  @IsString()
  promptVersion?: string;
}

export class TraceQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  provider?: string;

  @ApiPropertyOptional({ enum: TraceStatusDto })
  @IsOptional()
  @IsEnum(TraceStatusDto)
  status?: TraceStatusDto;

  @ApiPropertyOptional({ description: 'Full-text search on prompt/completion' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  promptVersion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiPropertyOptional({ description: 'Min latency in ms' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minLatency?: number;

  @ApiPropertyOptional({ description: 'Max latency in ms' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxLatency?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({ description: 'ISO date string' })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ description: 'ISO date string' })
  @IsOptional()
  @IsString()
  to?: string;
}
