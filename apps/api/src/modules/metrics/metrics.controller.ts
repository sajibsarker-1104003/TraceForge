import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TracesService } from '../traces/traces.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Metrics')
@Controller('metrics')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MetricsController {
  constructor(private traces: TracesService) {}

  @Get('overview')
  @ApiOperation({
    summary: 'Dashboard overview metrics (latency percentiles, cost, success rate)',
  })
  overview(@Query('from') from?: string, @Query('to') to?: string) {
    return this.traces.getStats(from, to);
  }
}
