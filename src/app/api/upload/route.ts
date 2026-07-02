import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import prisma from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { indexContent, generateSummary } from '@/lib/ai/rag';

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '52428800');
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large' }, { status: 413 });
    }

    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'File type not supported' }, { status: 400 });
    }

    // Save file
    const uploadDir = join(process.cwd(), process.env.UPLOAD_DIR || './uploads');
    await mkdir(uploadDir, { recursive: true });

    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = join(uploadDir, fileName);
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Create upload record
    const upload = await prisma.upload.create({
      data: {
        fileName: file.name,
        filePath: filePath,
        mimeType: file.type,
        size: file.size,
        userId: session.userId,
      },
    });

    // Extract text based on file type
    let extractedText = '';
    try {
      if (file.type === 'text/plain' || file.type === 'text/markdown') {
        extractedText = Buffer.from(bytes).toString('utf-8');
      } else if (file.type === 'application/pdf') {
        const { PDFParse } = await import('pdf-parse');
        const parser = new PDFParse({ data: Buffer.from(bytes) });
        const pdfData = await parser.getText();
        extractedText = pdfData.text;
      } else if (file.type.includes('wordprocessingml')) {
        const mammoth = await import('mammoth');
        const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
        extractedText = result.value;
      }
    } catch (error) {
      console.error('Text extraction failed:', error);
    }

    // Create document record
    const document = await prisma.document.create({
      data: {
        title: file.name.replace(/\.[^/.]+$/, ''),
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        status: extractedText ? 'COMPLETED' : 'FAILED',
        extractedText: extractedText || null,
        userId: session.userId,
        uploadId: upload.id,
        processedAt: new Date(),
      },
    });

    // Background: Index content if extracted
    if (extractedText) {
      indexContent(document.id, 'document', extractedText, document.title).catch(console.error);

      // Generate summary
      generateSummary(extractedText).then(async (summary) => {
        await prisma.document.update({
          where: { id: document.id },
          data: { summary },
        });
      }).catch(console.error);
    }

    // Update analytics
    await prisma.userAnalytics.update({
      where: { userId: session.userId },
      data: { totalDocuments: { increment: 1 } },
    }).catch(() => {});

    return NextResponse.json({ document, upload }, { status: 201 });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
