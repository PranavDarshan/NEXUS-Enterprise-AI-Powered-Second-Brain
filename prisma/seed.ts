import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'prisma', 'nexus.db');
const adapter = new PrismaBetterSqlite3({ url: 'file:' + dbPath });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo1234', 12);
  
  const user = await prisma.user.upsert({
    where: { email: 'demo@nexus.app' },
    update: {},
    create: {
      email: 'demo@nexus.app',
      name: 'Demo User',
      passwordHash: hashedPassword,
      role: 'USER',
      onboardedAt: new Date(),
    },
  });

  console.log(`✅ Created demo user: ${user.email}`);

  // Create user analytics
  await prisma.userAnalytics.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      totalNotes: 0,
      totalDocuments: 0,
      totalSearches: 0,
      totalAiQueries: 0,
      totalTags: 0,
    },
  });

  // Create sample project
  const project = await prisma.project.upsert({
    where: { userId_slug: { userId: user.id, slug: 'getting-started' } },
    update: {},
    create: {
      name: 'Getting Started',
      slug: 'getting-started',
      description: 'Your first project to explore NEXUS features',
      icon: '🚀',
      color: '#6366f1',
      type: 'GENERAL',
      userId: user.id,
    },
  });

  console.log(`✅ Created sample project: ${project.name}`);

  // Create sample tags
  const tags = ['ai', 'productivity', 'research', 'ideas'];
  for (const tagName of tags) {
    await prisma.tag.upsert({
      where: { userId_name: { userId: user.id, name: tagName } },
      update: {},
      create: {
        name: tagName,
        userId: user.id,
      },
    });
  }

  console.log(`✅ Created ${tags.length} sample tags`);

  // Create sample notes
  const sampleNotes = [
    {
      title: 'Welcome to NEXUS',
      content: `# Welcome to NEXUS 🧠

NEXUS is your AI-powered second brain. Here's how to get started:

## Core Features

1. **📝 Notes** — Create and organize notes with Markdown support
2. **🔍 Search** — Find anything with semantic (AI) search
3. **💬 AI Chat** — Ask questions about your knowledge base
4. **🕸️ Knowledge Graph** — Visualize connections between your notes
5. **📤 Upload** — Import PDFs, DOCX files, and more

## Getting the Most Out of NEXUS

- Start by writing notes about things you're learning
- Upload research papers and documents
- Ask the AI questions to discover connections
- Use the Knowledge Graph to explore relationships

Happy learning! 🚀`,
      type: 'NOTE',
      isPinned: true,
      tags: ['productivity'],
    },
    {
      title: 'How RAG Works',
      content: `# How RAG (Retrieval-Augmented Generation) Works

RAG is a technique that enhances AI responses by retrieving relevant context from a knowledge base.

## The RAG Pipeline

1. **Chunking** — Documents are split into smaller chunks
2. **Embedding** — Each chunk is converted to a vector representation
3. **Storage** — Vectors are stored in a vector database (pgvector)
4. **Retrieval** — When you ask a question, similar chunks are retrieved
5. **Generation** — The LLM generates an answer using retrieved context

## Why NEXUS Uses RAG

RAG allows the AI to answer questions specifically about YOUR knowledge base, not just its training data.

## Benefits

- Accurate, cited answers
- Up-to-date information
- Personalized to your knowledge
- Reduces hallucination`,
      type: 'RESEARCH',
      tags: ['ai', 'research'],
    },
    {
      title: 'My First Idea',
      content: `# Building a Personal Knowledge System

## The Problem

We read, learn, and experience so much every day, but most of it is forgotten.

## The Solution

Build a system that:
- Captures everything you want to remember
- Connects ideas automatically
- Makes retrieval effortless
- Grows smarter over time

## Key Principles

1. **Capture Everything** — Don't filter, just capture
2. **Connect Ideas** — Let the AI find patterns
3. **Review Regularly** — Spaced repetition works
4. **Share Insights** — Teaching solidifies learning`,
      type: 'IDEA',
      tags: ['ideas', 'productivity'],
    },
  ];

  for (const noteData of sampleNotes) {
    const { tags: noteTags, ...noteFields } = noteData;
    
    const note = await prisma.note.create({
      data: {
        ...noteFields,
        wordCount: noteFields.content.split(/\s+/).length,
        readingTime: Math.ceil(noteFields.content.split(/\s+/).length / 200),
        userId: user.id,
        projectId: project.id,
      },
    });

    // Attach tags
    for (const tagName of noteTags) {
      const tag = await prisma.tag.findUnique({
        where: { userId_name: { userId: user.id, name: tagName } },
      });
      if (tag) {
        await prisma.noteTag.upsert({
          where: { noteId_tagId: { noteId: note.id, tagId: tag.id } },
          update: {},
          create: { noteId: note.id, tagId: tag.id },
        });
      }
    }

    console.log(`✅ Created note: ${note.title}`);
  }

  // Update analytics
  await prisma.userAnalytics.update({
    where: { userId: user.id },
    data: {
      totalNotes: sampleNotes.length,
      totalTags: tags.length,
    },
  });

  console.log('\n🎉 Database seeded successfully!');
  console.log('\n📧 Demo Account:');
  console.log('   Email: demo@nexus.app');
  console.log('   Password: demo1234');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
