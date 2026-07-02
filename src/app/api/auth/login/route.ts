import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { verifyPassword, createSession } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const ua = request.headers.get('user-agent') || 'unknown';
    await createSession(user.id, ip, ua);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    const err = error as { code?: string; message?: string };
    if (err.code === 'P1001' || err.message?.includes('ECONNREFUSED') || err.message?.includes('connect')) {
      return NextResponse.json(
        { error: 'Database not connected. Please ensure PostgreSQL is running.' },
        { status: 503 }
      );
    }
    if (err.code === 'P2021' || err.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Database tables not set up. Please run: npx prisma db push' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
