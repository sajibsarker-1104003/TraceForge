import { IsString, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePromptVersionDto {
  @ApiProperty({ example: 'system-rag' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'v2' })
  @IsString()
  version: string;

  @ApiProperty({ example: 'You are a helpful assistant. Use only the provided context...' })
  @IsString()
  template: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
