import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateDatasetDto,
  CreateEvaluationRunDto,
  AddDatasetItemDto,
} from './dto/evaluation.dto';

/**
 * Simple evaluation metrics (portfolio-ready).
 * In production you would call an LLM-as-judge or use RAGAS / DeepEval.
 * The structure is ready for that upgrade.
 */
function computeMetrics(params: {
  question: string;
  generatedAnswer: string | null;
  context: string | null;
  referenceAnswer: string | null;
}) {
  const { generatedAnswer, context, referenceAnswer } = params;

  if (!generatedAnswer) {
    return {
      faithfulness: 0,
      answerRelevance: 0,
      hallucinationScore: 1,
      hasAnswer: false,
    };
  }

  const answerLower = generatedAnswer.toLowerCase();
  const contextLower = (context || '').toLowerCase();
  const refLower = (referenceAnswer || '').toLowerCase();

  // Very simple heuristics for demo (replace with LLM judge later)
  // Faithfulness: overlap of answer tokens that appear in context
  let faithfulness = 0.5;
  if (context) {
    const answerTokens = new Set(answerLower.split(/\s+/).filter((t) => t.length > 3));
    const contextTokens = new Set(contextLower.split(/\s+/).filter((t) => t.length > 3));
    let overlap = 0;
    answerTokens.forEach((t) => {
      if (contextTokens.has(t)) overlap++;
    });
    faithfulness = answerTokens.size > 0 ? overlap / answerTokens.size : 0;
  }

  // Answer relevance vs reference
  let answerRelevance = 0.5;
  if (referenceAnswer) {
    const answerTokens = new Set(answerLower.split(/\s+/).filter((t) => t.length > 3));
    const refTokens = new Set(refLower.split(/\s+/).filter((t) => t.length > 3));
    let overlap = 0;
    answerTokens.forEach((t) => {
      if (refTokens.has(t)) overlap++;
    });
    answerRelevance = answerTokens.size > 0 ? Math.min(1, (overlap / answerTokens.size) * 1.2) : 0;
  }

  // Hallucination score (1 = likely hallucinated)
  const hallucinationScore = Math.max(0, 1 - faithfulness);

  return {
    faithfulness: Number(faithfulness.toFixed(3)),
    answerRelevance: Number(answerRelevance.toFixed(3)),
    hallucinationScore: Number(hallucinationScore.toFixed(3)),
    hasAnswer: true,
  };
}

@Injectable()
export class EvaluationsService {
  constructor(private prisma: PrismaService) {}

  // ---------- Datasets ----------
  async createDataset(dto: CreateDatasetDto) {
    return this.prisma.evaluationDataset.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async listDatasets() {
    return this.prisma.evaluationDataset.findMany({
      include: { _count: { select: { items: true, runs: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDataset(id: string) {
    const ds = await this.prisma.evaluationDataset.findUnique({
      where: { id },
      include: { items: true, runs: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
    if (!ds) throw new NotFoundException('Dataset not found');
    return ds;
  }

  async addItem(datasetId: string, dto: AddDatasetItemDto) {
    await this.getDataset(datasetId);
    return this.prisma.evaluationItem.create({
      data: {
        datasetId,
        question: dto.question,
        context: dto.context,
        answer: dto.answer,
        metadata: dto.metadata || {},
      },
    });
  }

  // ---------- Runs ----------
  async createRun(dto: CreateEvaluationRunDto) {
    const dataset = await this.prisma.evaluationDataset.findUnique({
      where: { id: dto.datasetId },
      include: { items: true },
    });
    if (!dataset) throw new NotFoundException('Dataset not found');
    if (dataset.items.length === 0) {
      throw new BadRequestException('Dataset has no items');
    }

    const run = await this.prisma.evaluationRun.create({
      data: {
        datasetId: dto.datasetId,
        name: dto.name,
        model: dto.model,
        provider: dto.provider,
        promptVersion: dto.promptVersion,
        config: dto.config || {},
        status: 'pending',
      },
    });

    // For portfolio: run evaluation synchronously with provided answers or simple mock.
    // In real system this would be a background job that calls your RAG / agent.
    return this.executeRun(run.id, dto.generatedAnswers);
  }

  /**
   * generatedAnswers: optional map of itemId -> generated answer.
   * If not provided we use a placeholder to demonstrate the metrics pipeline.
   */
  async executeRun(
    runId: string,
    generatedAnswers?: Record<string, string>,
  ) {
    const run = await this.prisma.evaluationRun.findUnique({
      where: { id: runId },
      include: { dataset: { include: { items: true } } },
    });
    if (!run) throw new NotFoundException('Run not found');

    await this.prisma.evaluationRun.update({
      where: { id: runId },
      data: { status: 'running', startedAt: new Date() },
    });

    const itemResults: any[] = [];
    let totalFaithfulness = 0;
    let totalRelevance = 0;
    let totalHallucination = 0;
    let answered = 0;

    for (const item of run.dataset.items) {
      const generated =
        generatedAnswers?.[item.id] ||
        `Placeholder answer for: ${item.question.slice(0, 60)}... (replace with real generation)`;

      const metrics = computeMetrics({
        question: item.question,
        generatedAnswer: generated,
        context: item.context,
        referenceAnswer: item.answer,
      });

      const result = await this.prisma.evaluationResult.create({
        data: {
          runId,
          itemId: item.id,
          question: item.question,
          generatedAnswer: generated,
          context: item.context,
          metrics,
          latencyMs: 0,
          costUsd: 0,
        },
      });

      itemResults.push(result);
      if (metrics.hasAnswer) {
        totalFaithfulness += metrics.faithfulness;
        totalRelevance += metrics.answerRelevance;
        totalHallucination += metrics.hallucinationScore;
        answered++;
      }
    }

    const n = answered || 1;
    const aggregated = {
      itemCount: run.dataset.items.length,
      answeredCount: answered,
      avgFaithfulness: Number((totalFaithfulness / n).toFixed(3)),
      avgAnswerRelevance: Number((totalRelevance / n).toFixed(3)),
      avgHallucinationScore: Number((totalHallucination / n).toFixed(3)),
      // You can add toolSuccessRate, latency percentiles, cost, etc.
    };

    const updated = await this.prisma.evaluationRun.update({
      where: { id: runId },
      data: {
        status: 'completed',
        results: aggregated,
        finishedAt: new Date(),
      },
      include: { itemResults: true },
    });

    return updated;
  }

  async listRuns(datasetId?: string) {
    return this.prisma.evaluationRun.findMany({
      where: datasetId ? { datasetId } : undefined,
      include: {
        dataset: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRun(id: string) {
    const run = await this.prisma.evaluationRun.findUnique({
      where: { id },
      include: {
        dataset: true,
        itemResults: true,
      },
    });
    if (!run) throw new NotFoundException('Evaluation run not found');
    return run;
  }
}
