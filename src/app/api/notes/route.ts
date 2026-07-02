import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { indexContent, autoTagContent, generateSummary } from '@/lib/ai/rag';
import { wordCount, estimateReadingTime, slugify } from '@/lib/utils';

// GET /api/notes - List notes
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    
    const projectId = searchParams.get('projectId');
    const type = searchParams.get('type');
    const tag = searchParams.get('tag');
    const sort = searchParams.get('sort') || 'updatedAt';
    const order = searchParams.get('order') || 'desc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search');

    const where: Record<string, unknown> = {
      userId: session.userId,
      trashedAt: null,
      archivedAt: null,
    };

    if (projectId) where.projectId = projectId;
    if (type) where.type = type;
    if (tag) {
      where.tags = { some: { tag: { name: tag } } };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [notes, total] = await Promise.all([
      prisma.note.findMany({
        where,
        include: {
          tags: { include: { tag: true } },
          project: { select: { id: true, name: true, color: true } },
          _count: { select: { backlinksFrom: true, backlinksTo: true } },
        },
        orderBy: { [sort]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.note.count({ where }),
    ]);

    return NextResponse.json({
      notes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('List notes error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/notes - Create note
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { title, content, type, projectId, tags, parentId } = body;

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    const noteContent = content || '';
    const wc = wordCount(noteContent);
    const rt = estimateReadingTime(noteContent);

    // Create note
    const note = await prisma.note.create({
      data: {
        title,
        content: noteContent,
        type: type || 'NOTE',
        wordCount: wc,
        readingTime: rt,
        userId: session.userId,
        projectId: projectId || undefined,
        parentId: parentId || undefined,
      },
      include: {
        tags: { include: { tag: true } },
        project: { select: { id: true, name: true, color: true } },
      },
    });

    // Process tags
    let finalTags = tags && tags.length > 0 ? tags : [];

    // Auto-tag if no tags provided (Synchronously, using Groq AI)
    if (finalTags.length === 0) {
      try {
        const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
        const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
        const preferredModel = request.headers.get('x-preferred-model') || undefined;
        const apiKeys = { groqApiKey, openaiApiKey };
        
        const textToTag = `${title}\n\n${noteContent}`;
        const autoTags = await autoTagContent(textToTag, apiKeys, preferredModel);
        if (autoTags && autoTags.tags && autoTags.tags.length > 0) {
          finalTags = autoTags.tags.slice(0, 5);
        }
      } catch (err) {
        console.error('Failed to auto-tag note content:', err);
      }
    }

    if (finalTags && finalTags.length > 0) {
      for (const tagName of finalTags) {
        const tag = await prisma.tag.upsert({
          where: {
            userId_name: {
              userId: session.userId,
              name: tagName.toLowerCase(),
            },
          },
          update: {},
          create: {
            name: tagName.toLowerCase(),
            userId: session.userId,
          },
        });

        await prisma.noteTag.create({
          data: { noteId: note.id, tagId: tag.id },
        });
      }
    }

    // Background: Index content
    if (noteContent.length > 50) {
      indexContent(note.id, 'note', noteContent, title).catch(console.error);
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        action: 'CREATE',
        entity: 'note',
        entityId: note.id,
        userId: session.userId,
        metadata: JSON.stringify({ title }),
      },
    });

    // Update analytics
    await prisma.userAnalytics.update({
      where: { userId: session.userId },
      data: { totalNotes: { increment: 1 } },
    }).catch(() => {});

    // Fetch fully updated note with its tags
    const updatedNote = await prisma.note.findUnique({
      where: { id: note.id },
      include: {
        tags: { include: { tag: true } },
        project: { select: { id: true, name: true, color: true } },
      },
    });

    return NextResponse.json({ note: updatedNote || note }, { status: 201 });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Create note error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
