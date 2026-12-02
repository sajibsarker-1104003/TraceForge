import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EvaluationsService } from './evaluations.service';
import {
  CreateDatasetDto,
  CreateEvaluationRunDto,
  AddDatasetItemDto,
} from './dto/evaluation.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Evaluations')
@Controller('evaluations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EvaluationsController {
  constructor(private evaluations: EvaluationsService) {}

  // Datasets
  @Post('datasets')
  @ApiOperation({ summary: 'Create an evaluation dataset' })
  createDataset(@Body() dto: CreateDatasetDto) {
    return this.evaluations.createDataset(dto);
  }

  @Get('datasets')
  @ApiOperation({ summary: 'List datasets' })
  listDatasets() {
    return this.evaluations.listDatasets();
  }

  @Get('datasets/:id')
  @ApiOperation({ summary: 'Get dataset with items' })
  getDataset(@Param('id') id: string) {
    return this.evaluations.getDataset(id);
  }

  @Post('datasets/:id/items')
  @ApiOperation({ summary: 'Add an item to a dataset' })
  addItem(@Param('id') id: string, @Body() dto: AddDatasetItemDto) {
    return this.evaluations.addItem(id, dto);
  }

  // Runs
  @Post('runs')
  @ApiOperation({
    summary:
      'Create and execute an evaluation run (metrics computed immediately for portfolio demo)',
  })
  createRun(@Body() dto: CreateEvaluationRunDto) {
    return this.evaluations.createRun(dto);
  }

  @Get('runs')
  @ApiOperation({ summary: 'List evaluation runs' })
  listRuns(@Query('datasetId') datasetId?: string) {
    return this.evaluations.listRuns(datasetId);
  }

  @Get('runs/:id')
  @ApiOperation({ summary: 'Get evaluation run details + item results' })
  getRun(@Param('id') id: string) {
    return this.evaluations.getRun(id);
  }
}
