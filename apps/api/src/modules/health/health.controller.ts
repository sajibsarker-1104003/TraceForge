import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Health check' })
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        service: 'traceforge-api',
        timestamp: new Date().toISOString(),
        database: 'up',
      };
    } catch {
      return {
        status: 'degraded',
        service: 'traceforge-api',
        timestamp: new Date().toISOString(),
        database: 'down',
      };
    }
  }
}
