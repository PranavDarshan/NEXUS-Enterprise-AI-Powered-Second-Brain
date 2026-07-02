import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  try {
    const session = await requireAuth();

    const [
      totalNotes,
      totalDocuments,
      recentNotes,
      totalTags,
      totalProjects,
      totalConversations,
      analytics,
      recentActivity,
    ] = await Promise.all([
      prisma.note.count({
        where: { userId: session.userId, trashedAt: null },
      }),
      prisma.document.count({
        where: { userId: session.userId },
      }),
      prisma.note.findMany({
        where: { userId: session.userId, trashedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        include: {
          tags: { include: { tag: true } },
          project: { select: { id: true, name: true, color: true } },
        },
      }),
      prisma.tag.count({ where: { userId: session.userId } }),
      prisma.project.count({
        where: { userId: session.userId, archivedAt: null },
      }),
      prisma.aiConversation.count({ where: { userId: session.userId } }),
      prisma.userAnalytics.findUnique({
        where: { userId: session.userId },
      }),
      prisma.activityLog.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // Get notes by type
    const notesByType = await prisma.note.groupBy({
      by: ['type'],
      where: { userId: session.userId, trashedAt: null },
      _count: true,
    });

    // Get top tags — Prisma-native, works with SQLite
    const tagsWithCounts = await prisma.tag.findMany({
      where: { userId: session.userId },
      include: { _count: { select: { notes: true } } },
      orderBy: { notes: { _count: 'desc' } },
      take: 10,
    });
    const topTags = tagsWithCounts.map((t) => ({
      name: t.name,
      count: t._count.notes,
    }));

    return NextResponse.json({
      stats: {
        totalNotes,
        totalDocuments,
        totalTags,
        totalProjects,
        totalConversations,
        totalSearches: analytics?.totalSearches || 0,
        totalAiQueries: analytics?.totalAiQueries || 0,
        knowledgeScore: analytics?.knowledgeScore || 0,
        notesByType: notesByType.map((n) => ({
          type: n.type,
          count: n._count,
        })),
        topTags,
      },
      recentNotes,
      recentActivity,
    });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
