import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { TracesModule } from '../traces/traces.module';

@Module({
  imports: [TracesModule],
  controllers: [MetricsController],
})
export class MetricsModule {}
