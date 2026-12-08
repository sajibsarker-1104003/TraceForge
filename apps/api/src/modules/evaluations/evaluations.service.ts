import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateDatasetDto,
  CreateEvaluationRunDto,
  AddDatasetItemDto,
} from './dto/evaluation.dto';

type JudgeKind = 'heuristic' | 'groq' | 'gemini';

interface JudgeMetrics {
  faithfulness: number;
  answerRelevance: number;
  hallucinationScore: number;
  hasAnswer: boolean;
  judge: JudgeKind;
  rawJudge?: string;
}

/** Heuristic metrics (always available). */
function computeHeuristicMetrics(params: {
  question: string;
  generatedAnswer: string | null;
  context: string | null;
  referenceAnswer: string | null;
}): JudgeMetrics {
  const { generatedAnswer, context, referenceAnswer } = params;

  if (!generatedAnswer) {
    return {
      faithfulness: 0,
      answerRelevance: 0,
      hallucinationScore: 1,
      hasAnswer: false,
      judge: 'heuristic' as const,
    };
  }

  const answerLower = generatedAnswer.toLowerCase();
  const contextLower = (context || '').toLowerCase();
  const refLower = (referenceAnswer || '').toLowerCase();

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

  let answerRelevance = 0.5;
  if (referenceAnswer) {
    const answerTokens = new Set(answerLower.split(/\s+/).filter((t) => t.length > 3));
    const refTokens = new Set(refLower.split(/\s+/).filter((t) => t.length > 3));
    let overlap = 0;
    answerTokens.forEach((t) => {
      if (refTokens.has(t)) overlap++;
    });
    answerRelevance =
      answerTokens.size > 0 ? Math.min(1, (overlap / answerTokens.size) * 1.2) : 0;
  }

  const hallucinationScore = Math.max(0, 1 - faithfulness);

  return {
    faithfulness: Number(faithfulness.toFixed(3)),
    answerRelevance: Number(answerRelevance.toFixed(3)),
    hallucinationScore: Number(hallucinationScore.toFixed(3)),
    hasAnswer: true,
    judge: 'heuristic' as const,
  };
}

/**
 * Optional LLM-as-judge via Groq or Gemini.
 * Set GROQ_API_KEY or GEMINI_API_KEY in env to enable.
 * Falls back to heuristic on missing key / errors.
 */
async function computeLlmJudgeMetrics(params: {
  question: string;
  generatedAnswer: string | null;
  context: string | null;
  referenceAnswer: string | null;
}): Promise<JudgeMetrics> {
  const { question, generatedAnswer, context, referenceAnswer } = params;
  if (!generatedAnswer) return computeHeuristicMetrics(params);

  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!groqKey && !geminiKey) {
    return computeHeuristicMetrics(params);
  }

  const judgePrompt = `You are an evaluation judge for RAG/LLM answers.
Score the generated answer on a 0-1 scale.

Question: ${question}
Context: ${context || '(none)'}
Reference answer: ${referenceAnswer || '(none)'}
Generated answer: ${generatedAnswer}

Return ONLY valid JSON with keys:
- faithfulness: number 0-1 (how grounded in context)
- answerRelevance: number 0-1 (how relevant / correct vs question and reference)
- hallucinationScore: number 0-1 (1 = heavily hallucinated)
- reason: short string`;

  try {
    let text = '';

    if (groqKey) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: process.env.GROQ_JUDGE_MODEL || 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: 'You output only valid JSON.' },
            { role: 'user', content: judgePrompt },
          ],
          temperature: 0,
          response_format: { type: 'json_object' },
        }),
      });
      if (!res.ok) throw new Error(`Groq ${res.status}`);
      const data = await res.json();
      text = data.choices?.[0]?.message?.content || '';
    } else if (geminiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_JUDGE_MODEL || 'gemini-2.0-flash'}:generateContent?key=${geminiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: judgePrompt }] }],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) throw new Error(`Gemini ${res.status}`);
      const data = await res.json();
      text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const parsed = JSON.parse(text);
    const clamp = (n: any) => Math.max(0, Math.min(1, Number(n) || 0));

    return {
      faithfulness: Number(clamp(parsed.faithfulness).toFixed(3)),
      answerRelevance: Number(clamp(parsed.answerRelevance).toFixed(3)),
      hallucinationScore: Number(clamp(parsed.hallucinationScore).toFixed(3)),
      hasAnswer: true,
      judge: groqKey ? 'groq' : 'gemini',
      rawJudge: text,
    };
  } catch (err) {
    console.warn('LLM judge failed, falling back to heuristic:', (err as Error).message);
    return computeHeuristicMetrics(params);
  }
}

@Injectable()
export class EvaluationsService {
  constructor(private prisma: PrismaService) {}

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
      include: { items: true },
    });
    if (!ds) throw new NotFoundException('Dataset not found');
    return ds;
  }

  async addItem(datasetId: string, dto: AddDatasetItemDto) {
    const ds = await this.prisma.evaluationDataset.findUnique({ where: { id: datasetId } });
    if (!ds) throw new NotFoundException('Dataset not found');

    return this.prisma.evaluationItem.create({
      data: {
        datasetId,
        question: dto.question,
        context: dto.context,
        answer: dto.answer,
        metadata: dto.metadata ?? undefined,
      },
    });
  }

  async createRun(dto: CreateEvaluationRunDto) {
    const dataset = await this.prisma.evaluationDataset.findUnique({
      where: { id: dto.datasetId },
      include: { items: true },
    });
    if (!dataset) throw new NotFoundException('Dataset not found');
    if (!dataset.items.length) throw new BadRequestException('Dataset has no items');

    const run = await this.prisma.evaluationRun.create({
      data: {
        datasetId: dto.datasetId,
        name: dto.name,
        model: dto.model,
        provider: dto.provider,
        promptVersion: dto.promptVersion,
        config: dto.config ?? undefined,
        status: 'pending',
      },
    });

    return this.executeRun(run.id, dto.generatedAnswers);
  }

  private async executeRun(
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

    const useLlm =
      process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
        ? true
        : false;

    let totalFaithfulness = 0;
    let totalRelevance = 0;
    let totalHallucination = 0;
    let answered = 0;
    let judgeUsed = 'heuristic';

    for (const item of run.dataset.items) {
      const generated =
        generatedAnswers?.[item.id] ||
        `Placeholder answer for: ${item.question.slice(0, 60)}... (replace with real generation)`;

      const metrics = useLlm
        ? await computeLlmJudgeMetrics({
            question: item.question,
            generatedAnswer: generated,
            context: item.context,
            referenceAnswer: item.answer,
          })
        : computeHeuristicMetrics({
            question: item.question,
            generatedAnswer: generated,
            context: item.context,
            referenceAnswer: item.answer,
          });

      judgeUsed = (metrics as any).judge || judgeUsed;

      await this.prisma.evaluationResult.create({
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
      judge: judgeUsed,
    };

    return this.prisma.evaluationRun.update({
      where: { id: runId },
      data: {
        status: 'completed',
        results: aggregated,
        finishedAt: new Date(),
      },
      include: { itemResults: true },
    });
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
