import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTraceDto, TraceQueryDto } from './dto/trace.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class TracesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTraceDto) {
    const existing = await this.prisma.trace.findUnique({
      where: { traceId: dto.traceId },
    });
    if (existing) {
      // Idempotent: return existing instead of erroring
      return existing;
    }

    const totalTokens = (dto.inputTokens || 0) + (dto.outputTokens || 0);

    return this.prisma.trace.create({
      data: {
        traceId: dto.traceId,
        prompt: dto.prompt,
        completion: dto.completion,
        model: dto.model,
        provider: dto.provider,
        status: dto.status || 'success',
        latencyMs: dto.latencyMs || 0,
        inputTokens: dto.inputTokens || 0,
        outputTokens: dto.outputTokens || 0,
        totalTokens,
        costUsd: dto.costUsd || 0,
        errorMessage: dto.errorMessage,
        toolCalls: dto.toolCalls ?? Prisma.JsonNull,
        tags: dto.tags || [],
        metadata: dto.metadata ?? Prisma.JsonNull,
        sessionId: dto.sessionId,
        userId: dto.userId,
        promptVersion: dto.promptVersion,
      },
    });
  }

  async findAll(query: TraceQueryDto) {
    const where: Prisma.TraceWhereInput = {};

    if (query.model) where.model = query.model;
    if (query.provider) where.provider = query.provider;
    if (query.status) where.status = query.status;
    if (query.tag) where.tags = { has: query.tag };
    if (query.promptVersion) where.promptVersion = query.promptVersion;
    if (query.sessionId) where.sessionId = query.sessionId;

    if (query.minLatency !== undefined || query.maxLatency !== undefined) {
      where.latencyMs = {};
      if (query.minLatency !== undefined) where.latencyMs.gte = query.minLatency;
      if (query.maxLatency !== undefined) where.latencyMs.lte = query.maxLatency;
    }

    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to) where.createdAt.lte = new Date(query.to);
    }

    if ((query as any).q) {
      const q = String((query as any).q);
      where.OR = [
        { prompt: { contains: q, mode: 'insensitive' } },
        { completion: { contains: q, mode: 'insensitive' } },
        { traceId: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.trace.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: query.limit || 50,
        skip: query.offset || 0,
      }),
      this.prisma.trace.count({ where }),
    ]);

    return { items, total, limit: query.limit || 50, offset: query.offset || 0 };
  }

  async findOne(id: string) {
    const trace = await this.prisma.trace.findFirst({
      where: {
        OR: [{ id }, { traceId: id }],
      },
    });
    if (!trace) throw new NotFoundException('Trace not found');
    return trace;
  }

  async getStats(from?: string, to?: string) {
    const where: Prisma.TraceWhereInput = {};
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from);
      if (to) where.createdAt.lte = new Date(to);
    }

    const traces = await this.prisma.trace.findMany({
      where,
      select: {
        latencyMs: true,
        costUsd: true,
        status: true,
        model: true,
        provider: true,
        totalTokens: true,
      },
    });

    if (traces.length === 0) {
      return {
        totalTraces: 0,
        successRate: 0,
        avgLatencyMs: 0,
        p50LatencyMs: 0,
        p95LatencyMs: 0,
        totalCostUsd: 0,
        totalTokens: 0,
        byModel: {},
        byProvider: {},
      };
    }

    const latencies = traces.map((t) => t.latencyMs).sort((a, b) => a - b);
    const successCount = traces.filter((t) => t.status === 'success').length;

    const byModel: Record<string, { count: number; cost: number; avgLatency: number }> = {};
    const byProvider: Record<string, { count: number; cost: number }> = {};

    for (const t of traces) {
      if (!byModel[t.model]) byModel[t.model] = { count: 0, cost: 0, avgLatency: 0 };
      byModel[t.model].count++;
      byModel[t.model].cost += t.costUsd;
      byModel[t.model].avgLatency += t.latencyMs;

      if (!byProvider[t.provider]) byProvider[t.provider] = { count: 0, cost: 0 };
      byProvider[t.provider].count++;
      byProvider[t.provider].cost += t.costUsd;
    }

    for (const m of Object.keys(byModel)) {
      byModel[m].avgLatency = Math.round(byModel[m].avgLatency / byModel[m].count);
      byModel[m].cost = Number(byModel[m].cost.toFixed(6));
    }
    for (const p of Object.keys(byProvider)) {
      byProvider[p].cost = Number(byProvider[p].cost.toFixed(6));
    }

    const buckets = [
      { label: '0-200', min: 0, max: 200 },
      { label: '200-500', min: 200, max: 500 },
      { label: '500-1000', min: 500, max: 1000 },
      { label: '1000-2000', min: 1000, max: 2000 },
      { label: '2000+', min: 2000, max: Infinity },
    ];
    const latencyBuckets = buckets.map((b) => ({
      label: b.label,
      count: latencies.filter((l) => l >= b.min && l < b.max).length,
    }));

    return {
      totalTraces: traces.length,
      successRate: Number(((successCount / traces.length) * 100).toFixed(2)),
      avgLatencyMs: Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length),
      p50LatencyMs: latencies[Math.floor(latencies.length * 0.5)],
      p95LatencyMs: latencies[Math.floor(latencies.length * 0.95)],
      totalCostUsd: Number(traces.reduce((s, t) => s + t.costUsd, 0).toFixed(6)),
      totalTokens: traces.reduce((s, t) => s + t.totalTokens, 0),
      byModel,
      byProvider,
      latencyBuckets,
    };
  }
}
