import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { TracesModule } from './modules/traces/traces.module';
import { EvaluationsModule } from './modules/evaluations/evaluations.module';
import { PromptsModule } from './modules/prompts/prompts.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    PrismaModule,
    AuthModule,
    TracesModule,
    EvaluationsModule,
    PromptsModule,
    MetricsModule,
    HealthModule,
  ],
})
export class AppModule {}
