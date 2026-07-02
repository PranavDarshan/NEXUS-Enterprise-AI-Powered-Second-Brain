import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { indexContent, autoTagContent } from '@/lib/ai/rag';
import { wordCount, estimateReadingTime } from '@/lib/utils';

// GET /api/notes/[id] - Get single note
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;

    const note = await prisma.note.findFirst({
      where: { id, userId: session.userId },
      include: {
        tags: { include: { tag: true } },
        project: { select: { id: true, name: true, color: true } },
        versions: { orderBy: { version: 'desc' }, take: 5 },
        backlinksFrom: {
          include: { toNote: { select: { id: true, title: true } } },
        },
        backlinksTo: {
          include: { fromNote: { select: { id: true, title: true } } },
        },
        children: { select: { id: true, title: true } },
        parent: { select: { id: true, title: true } },
      },
    });

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    // Log view activity
    await prisma.activityLog.create({
      data: {
        action: 'VIEW',
        entity: 'note',
        entityId: note.id,
        userId: session.userId,
      },
    });

    return NextResponse.json({ note });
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

// PATCH /api/notes/[id] - Update note
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.note.findFirst({
      where: { id, userId: session.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    // Create version before updating
    if (body.content && body.content !== existing.content) {
      const lastVersion = await prisma.noteVersion.findFirst({
        where: { noteId: id },
        orderBy: { version: 'desc' },
      });

      await prisma.noteVersion.create({
        data: {
          noteId: id,
          title: existing.title,
          content: existing.content,
          version: (lastVersion?.version || 0) + 1,
        },
      });
    }

    const updateData: Record<string, unknown> = {};
    if (body.title !== undefined) updateData.title = body.title;
    if (body.content !== undefined) {
      updateData.content = body.content;
      updateData.wordCount = wordCount(body.content);
      updateData.readingTime = estimateReadingTime(body.content);
    }
    if (body.type !== undefined) updateData.type = body.type;
    if (body.isPinned !== undefined) updateData.isPinned = body.isPinned;
    if (body.isFavorite !== undefined) updateData.isFavorite = body.isFavorite;
    if (body.projectId !== undefined) updateData.projectId = body.projectId || null;

    const note = await prisma.note.update({
      where: { id },
      data: updateData,
      include: {
        tags: { include: { tag: true } },
        project: { select: { id: true, name: true, color: true } },
      },
    });

    // Auto-tag after edit if content or title changed
    if (body.content !== undefined || body.title !== undefined) {
      try {
        const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
        const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
        const preferredModel = request.headers.get('x-preferred-model') || undefined;
        const apiKeys = { groqApiKey, openaiApiKey };

        const newTitle = body.title !== undefined ? body.title : existing.title;
        const newContent = body.content !== undefined ? body.content : existing.content;
        const textToTag = `${newTitle}\n\n${newContent}`;
        const autoTags = await autoTagContent(textToTag, apiKeys, preferredModel);

        if (autoTags && autoTags.tags && autoTags.tags.length > 0) {
          const finalTags = autoTags.tags.slice(0, 5);

          // Clear old note tags
          await prisma.noteTag.deleteMany({
            where: { noteId: id }
          });

          // Add new note tags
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
              data: { noteId: id, tagId: tag.id }
            });
          }
        }
      } catch (err) {
        console.error('Failed to auto-tag updated note:', err);
      }
    }

    // Re-index if content changed
    if (body.content) {
      indexContent(note.id, 'note', body.content, note.title).catch(
        console.error
      );
    }

    // Fetch fully updated note with its new tags
    const updatedNote = await prisma.note.findUnique({
      where: { id },
      include: {
        tags: { include: { tag: true } },
        project: { select: { id: true, name: true, color: true } },
      },
    });

    return NextResponse.json({ note: updatedNote || note });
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

// DELETE /api/notes/[id] - Soft delete note
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;

    const note = await prisma.note.findFirst({
      where: { id, userId: session.userId },
    });

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    // Soft delete
    await prisma.note.update({
      where: { id },
      data: { trashedAt: new Date() },
    });

    await prisma.activityLog.create({
      data: {
        action: 'DELETE',
        entity: 'note',
        entityId: id,
        userId: session.userId,
      },
    });

    return NextResponse.json({ success: true });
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
