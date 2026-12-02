import { IsString, IsOptional, IsObject, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDatasetDto {
  @ApiProperty({ example: 'RAG Golden Set v1' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

export class AddDatasetItemDto {
  @ApiProperty()
  @IsString()
  question: string;

  @ApiPropertyOptional({ description: 'Retrieved context / documents' })
  @IsOptional()
  @IsString()
  context?: string;

  @ApiPropertyOptional({ description: 'Reference / expected answer' })
  @IsOptional()
  @IsString()
  answer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateEvaluationRunDto {
  @ApiProperty()
  @IsString()
  datasetId: string;

  @ApiProperty({ example: 'gemini-2.0 vs gpt-4o prompt-v2' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  provider?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  promptVersion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  config?: Record<string, any>;

  @ApiPropertyOptional({
    description:
      'Optional map of datasetItemId -> generated answer. If omitted, placeholders are used.',
  })
  @IsOptional()
  @IsObject()
  generatedAnswers?: Record<string, string>;
}
