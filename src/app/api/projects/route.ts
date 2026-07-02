import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { slugify } from '@/lib/utils';

// GET /api/projects
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();

    const projects = await prisma.project.findMany({
      where: { userId: session.userId, archivedAt: null },
      include: {
        _count: {
          select: { notes: true, documents: true, tasks: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ projects });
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

// POST /api/projects
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { name, description, type, icon, color } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    const slug = slugify(name);

    const project = await prisma.project.create({
      data: {
        name,
        slug,
        description,
        type: type || 'GENERAL',
        icon: icon || '📁',
        color: color || '#6366f1',
        userId: session.userId,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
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
