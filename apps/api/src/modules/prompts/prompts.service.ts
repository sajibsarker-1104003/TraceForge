import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePromptVersionDto } from './dto/prompt.dto';

@Injectable()
export class PromptsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePromptVersionDto) {
    try {
      return await this.prisma.promptVersion.create({
        data: {
          name: dto.name,
          version: dto.version,
          template: dto.template,
          description: dto.description,
          tags: dto.tags || [],
          isActive: dto.isActive ?? true,
        },
      });
    } catch (e: any) {
      if (e.code === 'P2002') {
        throw new ConflictException('Prompt name + version already exists');
      }
      throw e;
    }
  }

  async list(name?: string) {
    return this.prisma.promptVersion.findMany({
      where: name ? { name } : undefined,
      orderBy: [{ name: 'asc' }, { version: 'desc' }],
    });
  }

  async get(id: string) {
    const p = await this.prisma.promptVersion.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Prompt version not found');
    return p;
  }

  async compare(name: string) {
    const versions = await this.prisma.promptVersion.findMany({
      where: { name },
      orderBy: { version: 'asc' },
    });

    // Also pull aggregate stats from traces that used these versions
    const stats = await this.prisma.trace.groupBy({
      by: ['promptVersion'],
      where: {
        promptVersion: { in: versions.map((v) => `${v.name}@${v.version}`) },
      },
      _count: true,
      _avg: { latencyMs: true, costUsd: true },
    });

    return { versions, stats };
  }
}
