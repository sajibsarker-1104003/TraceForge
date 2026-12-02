import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding TraceForge...');

  // Clean (optional for local)
  await prisma.evaluationResult.deleteMany();
  await prisma.evaluationRun.deleteMany();
  await prisma.evaluationItem.deleteMany();
  await prisma.evaluationDataset.deleteMany();
  await prisma.trace.deleteMany();
  await prisma.promptVersion.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.user.deleteMany();

  // Admin user
  const passwordHash = await bcrypt.hash('TraceForge2026!', 12);
  const user = await prisma.user.create({
    data: {
      email: 'admin@traceforge.dev',
      passwordHash,
      name: 'Sajib Sarker',
    },
  });

  const apiKey = await prisma.apiKey.create({
    data: {
      key: 'tf_demo_key_replace_in_production_abc123xyz',
      name: 'demo-ingestion',
      userId: user.id,
    },
  });

  console.log('User:', user.email);
  console.log('API Key:', apiKey.key);

  // Sample prompt versions
  await prisma.promptVersion.createMany({
    data: [
      {
        name: 'system-rag',
        version: 'v1',
        template:
          'You are a helpful assistant. Answer using only the provided context. If the context is insufficient, say you do not know.',
        description: 'Initial RAG system prompt',
        tags: ['rag'],
      },
      {
        name: 'system-rag',
        version: 'v2',
        template:
          'You are a precise technical assistant. Use ONLY the provided context. Cite sources when possible. If unsure, reply: "I don\'t have enough information."',
        description: 'Stricter, lower-hallucination prompt',
        tags: ['rag', 'production'],
      },
    ],
  });

  // Sample traces
  const models = [
    { model: 'gemini-2.0-flash', provider: 'gemini', costPer1k: 0.00015 },
    { model: 'llama-3.1-70b', provider: 'groq', costPer1k: 0.00059 },
    { model: 'gpt-4o-mini', provider: 'openai', costPer1k: 0.00015 },
  ];

  const tagsPool = [['rag', 'production'], ['agent', 'tool-use'], ['eval'], ['debug']];

  for (let i = 0; i < 40; i++) {
    const m = models[i % models.length];
    const inputTokens = 200 + Math.floor(Math.random() * 800);
    const outputTokens = 50 + Math.floor(Math.random() * 400);
    const latency = 300 + Math.floor(Math.random() * 1800);
    const cost = ((inputTokens + outputTokens) / 1000) * m.costPer1k;

    await prisma.trace.create({
      data: {
        traceId: randomUUID(),
        prompt: `Sample prompt #${i + 1}: Explain the difference between RAG and fine-tuning for domain knowledge.`,
        completion:
          i % 7 === 0
            ? null
            : 'RAG retrieves relevant documents at query time and conditions the LLM on that context, while fine-tuning updates model weights on domain data...',
        model: m.model,
        provider: m.provider,
        status: i % 11 === 0 ? 'error' : 'success',
        latencyMs: latency,
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costUsd: Number(cost.toFixed(6)),
        errorMessage: i % 11 === 0 ? 'Provider rate limit exceeded' : null,
        toolCalls:
          i % 5 === 0
            ? [
                {
                  name: 'search_docs',
                  arguments: { query: 'RAG vs fine-tuning' },
                  result: 'Found 3 documents',
                  latencyMs: 45,
                },
              ]
            : [],
        tags: tagsPool[i % tagsPool.length],
        promptVersion: i % 2 === 0 ? 'system-rag@v1' : 'system-rag@v2',
        sessionId: `sess_${Math.floor(i / 5)}`,
        metadata: { environment: 'demo', source: 'seed' },
      },
    });
  }

  // Evaluation dataset
  const dataset = await prisma.evaluationDataset.create({
    data: {
      name: 'RAG Golden Set v1',
      description: 'Core questions for measuring faithfulness and relevance of RAG answers',
    },
  });

  const items = [
    {
      question: 'What is the main advantage of RAG over fine-tuning?',
      context:
        'RAG allows the model to access up-to-date external knowledge without retraining. Fine-tuning embeds knowledge into weights and is expensive to update.',
      answer:
        'RAG can use up-to-date external knowledge without retraining the model, while fine-tuning is costly to keep current.',
    },
    {
      question: 'When should you prefer fine-tuning?',
      context:
        'Fine-tuning is preferred when you need consistent style, domain-specific reasoning patterns, or when retrieval is unreliable.',
      answer:
        'Prefer fine-tuning for consistent style, specialized reasoning patterns, or when retrieval quality is low.',
    },
    {
      question: 'How does a distance threshold help in RAG?',
      context:
        'A maximum cosine distance (e.g. 0.45) prevents the system from using irrelevant retrieved chunks, reducing hallucinations.',
      answer:
        'It filters out irrelevant retrieved documents so the model is less likely to hallucinate from bad context.',
    },
  ];

  for (const item of items) {
    await prisma.evaluationItem.create({
      data: { datasetId: dataset.id, ...item },
    });
  }

  console.log('Seed complete.');
  console.log('Login: admin@traceforge.dev / TraceForge2026!');
  console.log('Demo API Key:', apiKey.key);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
