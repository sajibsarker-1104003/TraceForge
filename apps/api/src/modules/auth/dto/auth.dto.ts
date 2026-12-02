import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'admin@traceforge.dev' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'TraceForge2026!', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: 'Sajib Sarker' })
  @IsOptional()
  @IsString()
  name?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@traceforge.dev' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'TraceForge2026!' })
  @IsString()
  password: string;
}

export class CreateApiKeyDto {
  @ApiProperty({ example: 'production-ingestion' })
  @IsString()
  name: string;
}
