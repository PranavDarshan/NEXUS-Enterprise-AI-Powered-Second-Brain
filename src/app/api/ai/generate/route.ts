import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { complete, prompts } from '@/lib/ai/groq';
import { hybridSearch } from '@/lib/ai/rag';

// POST /api/ai/generate - Generate content
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { type, topic, context: userContext } = body;

    if (!type || !topic) {
      return NextResponse.json(
        { error: 'Type and topic are required' },
        { status: 400 }
      );
    }

    // Search user's knowledge base for context
    const searchResults = await hybridSearch(topic, session.userId, 5);
    const kbContext = searchResults
      .map((r) => `[${r.title}]: ${r.content}`)
      .join('\n\n');

    const fullContext = [kbContext, userContext].filter(Boolean).join('\n\n---\n\n');

    const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
    const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
    const preferredModel = request.headers.get('x-preferred-model') || undefined;

    const response = await complete({
      messages: prompts.generateContent(type, topic, fullContext),
      maxTokens: 4000,
      temperature: 0.7,
      apiKeys: { groqApiKey, openaiApiKey },
      model: preferredModel,
    });

    return NextResponse.json({
      content: response.content,
      model: response.model,
      sources: searchResults.map((s) => ({
        id: s.id,
        title: s.title,
        type: s.type,
      })),
    });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(
      { error: 'Generation failed. Please try again.' },
      { status: 503 }
    );
  }
}
