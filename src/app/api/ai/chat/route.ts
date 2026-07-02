import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { ragQuery } from '@/lib/ai/rag';
import { complete, streamComplete, prompts } from '@/lib/ai/groq';

// GET /api/ai/chat - List conversations
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: Record<string, unknown> = { userId: session.userId };
    if (projectId) where.projectId = projectId;

    const conversations = await prisma.aiConversation.findMany({
      where,
      include: {
        messages: { take: 1, orderBy: { createdAt: 'desc' } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ conversations });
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

// POST /api/ai/chat - Send message
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { message, conversationId, projectId, type, scopedNoteIds } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await prisma.aiConversation.findFirst({
        where: { id: conversationId, userId: session.userId },
        include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
      });
    }

    if (!conversation) {
      conversation = await prisma.aiConversation.create({
        data: {
          title: message.substring(0, 100),
          type: type || 'CHAT',
          userId: session.userId,
          projectId: projectId || undefined,
        },
        include: { messages: true },
      });
    }

    // Save user message
    await prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: message,
      },
    });

    // Extract user-supplied API keys from request headers (sent by frontend)
    const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
    const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
    const apiKeys = { groqApiKey, openaiApiKey };

    // Use RAG to answer
    const startTime = Date.now();
    const { answer, sources, model } = await ragQuery(message, session.userId, apiKeys, {
      projectId: projectId || undefined,
      scopedNoteIds: scopedNoteIds || undefined,
    });
    const latencyMs = Date.now() - startTime;

    // Save assistant message
    const assistantMessage = await prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: answer,
        model,
        latencyMs,
        metadata: JSON.stringify({
          sources: sources.map((s) => ({
            id: s.id,
            type: s.type,
            title: s.title,
            score: s.score,
          })),
        }),
      },
    });

    // Update conversation
    await prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'AI_QUERY',
        entity: 'conversation',
        entityId: conversation.id,
        userId: session.userId,
        metadata: JSON.stringify({ query: message.substring(0, 200) }),
      },
    });

    await prisma.userAnalytics.update({
      where: { userId: session.userId },
      data: { totalAiQueries: { increment: 1 } },
    }).catch(() => {});

    return NextResponse.json({
      conversationId: conversation.id,
      message: assistantMessage,
      sources,
    });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('AI chat error:', error);
    return NextResponse.json(
      { error: 'AI service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }
}
