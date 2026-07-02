import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { hybridSearch, semanticSearch, fullTextSearch } from '@/lib/ai/rag';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    
    const query = searchParams.get('q');
    const mode = searchParams.get('mode') || 'hybrid';
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter "q" is required' },
        { status: 400 }
      );
    }

    const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
    const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
    const apiKeys = { groqApiKey, openaiApiKey };

    let results;
    switch (mode) {
      case 'semantic':
        results = await semanticSearch(query, session.userId, limit, apiKeys);
        break;
      case 'fulltext':
        results = await fullTextSearch(query, session.userId, limit);
        break;
      case 'hybrid':
      default:
        results = await hybridSearch(query, session.userId, limit, apiKeys);
        break;
    }

    // Log search activity
    const prisma = (await import('@/lib/db')).default;
    await prisma.activityLog.create({
      data: {
        action: 'SEARCH',
        entity: 'search',
        entityId: 'global',
        userId: session.userId,
        metadata: JSON.stringify({ query, mode, resultCount: results.length }),
      },
    });

    await prisma.userAnalytics.update({
      where: { userId: session.userId },
      data: { totalSearches: { increment: 1 } },
    }).catch(() => {});

    return NextResponse.json({ results, query, mode });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
