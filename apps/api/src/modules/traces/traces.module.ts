import { Module } from '@nestjs/common';
import { TracesService } from './traces.service';
import { TracesController } from './traces.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [TracesController],
  providers: [TracesService],
  exports: [TracesService],
})
export class TracesModule {}
