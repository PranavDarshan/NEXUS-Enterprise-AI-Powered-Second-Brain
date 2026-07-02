import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { complete } from '@/lib/ai/groq';

// GET /api/knowledge-graph
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');

    // Get nodes for the user's content
    const nodes = await prisma.knowledgeGraphNode.findMany({
      where: {
        OR: [
          { note: { userId: session.userId } },
          { document: { userId: session.userId } },
          { topicId: { not: null } },
        ],
      },
      include: {
        note: { select: { id: true, title: true } },
        document: { select: { id: true, title: true } },
        topic: { select: { id: true, name: true } },
      },
      take: limit,
    });

    const nodeIds = nodes.map((n) => n.id);

    const edges = await prisma.knowledgeGraphEdge.findMany({
      where: {
        AND: [
          { fromNodeId: { in: nodeIds } },
          { toNodeId: { in: nodeIds } },
        ],
      },
    });

    return NextResponse.json({
      nodes: nodes.map((n) => ({
        id: n.id,
        label: n.label,
        type: n.type,
        metadata: n.metadata,
        noteId: n.noteId,
        documentId: n.documentId,
        topicId: n.topicId,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.fromNodeId,
        target: e.toNodeId,
        relationship: e.relationship,
        weight: e.weight,
      })),
    });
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

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();

    // Extract user-supplied API keys from request headers
    const groqApiKey = request.headers.get('x-groq-api-key') || undefined;
    const openaiApiKey = request.headers.get('x-openai-api-key') || undefined;
    const apiKeys = { groqApiKey, openaiApiKey };

    // Get all user's notes
    const notes = await prisma.note.findMany({
      where: { userId: session.userId, trashedAt: null },
      include: { tags: { include: { tag: true } } },
      take: 100,
    });

    const nodeIds = notes.map((n) => `note-${n.id}`);

    // Recreate note nodes
    for (const note of notes) {
      await prisma.knowledgeGraphNode.upsert({
        where: { id: `note-${note.id}` },
        update: { label: note.title, metadata: JSON.stringify({ type: note.type }) },
        create: {
          id: `note-${note.id}`,
          label: note.title,
          type: 'NOTE',
          noteId: note.id,
          metadata: JSON.stringify({ type: note.type }),
        },
      });

      // Create tag nodes and direct tagging relationships
      for (const noteTag of note.tags) {
        const tagNodeId = `tag-${noteTag.tag.id}`;
        
        await prisma.knowledgeGraphNode.upsert({
          where: { id: tagNodeId },
          update: { label: noteTag.tag.name },
          create: {
            id: tagNodeId,
            label: noteTag.tag.name,
            type: 'TAG',
          },
        });

        await prisma.knowledgeGraphEdge.upsert({
          where: {
            fromNodeId_toNodeId_relationship: {
              fromNodeId: `note-${note.id}`,
              toNodeId: tagNodeId,
              relationship: 'tagged_with',
            },
          },
          update: {},
          create: {
            fromNodeId: `note-${note.id}`,
            toNodeId: tagNodeId,
            relationship: 'tagged_with',
            weight: 1.0,
          },
        });
      }
    }

    // Build the rest of the graph using AI
    if (notes.length > 1) {
      // Clear old non-tagged_with edges for this user's notes
      await prisma.knowledgeGraphEdge.deleteMany({
        where: {
          fromNodeId: { in: nodeIds },
          relationship: { not: 'tagged_with' },
        },
      });

      const notesData = notes.map(n => ({
        id: `note-${n.id}`,
        title: n.title,
        tags: n.tags.map(t => t.tag.name)
      }));

      const systemPrompt = `You are a knowledge graph architect. Your task is to analyze a user's notes and their tag names, and identify key semantic connections (relationships) between them.
Return a JSON object containing the edges of the knowledge graph:
{
  "edges": [
    {
      "from": "must be one of the note IDs (e.g. note-cl...) or a tag label node (e.g. tag-cl...)",
      "to": "must be one of the note IDs (e.g. note-cl...) or a tag label node (e.g. tag-cl...)",
      "relationship": "e.g., related, builds_on, contradicts, references",
      "weight": 1.0
    }
  ]
}
Choose only valid source and target IDs based on the notes list provided. Keep relationships clean, high-quality, and highly relevant. Return ONLY valid JSON.`;

      const userPrompt = `Build semantic relationships for these notes and tags:\n\n${JSON.stringify(notesData, null, 2)}`;

      try {
        const response = await complete({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          maxTokens: 1500,
          temperature: 0.3,
          jsonMode: true,
          apiKeys
        });

        const graphData = JSON.parse(response.content);
        if (graphData && Array.isArray(graphData.edges)) {
          for (const edge of graphData.edges) {
            const fromNodeExists = await prisma.knowledgeGraphNode.findUnique({ where: { id: edge.from } });
            const toNodeExists = await prisma.knowledgeGraphNode.findUnique({ where: { id: edge.to } });
            
            if (fromNodeExists && toNodeExists && edge.from !== edge.to) {
              await prisma.knowledgeGraphEdge.upsert({
                where: {
                  fromNodeId_toNodeId_relationship: {
                    fromNodeId: edge.from,
                    toNodeId: edge.to,
                    relationship: edge.relationship || 'related',
                  },
                },
                update: { weight: edge.weight || 1.0 },
                create: {
                  fromNodeId: edge.from,
                  toNodeId: edge.to,
                  relationship: edge.relationship || 'related',
                  weight: edge.weight || 1.0,
                },
              });
            }
          }
        }
      } catch (err) {
        console.error('AI graph builder failed, falling back to shared tags:', err);
        // Fallback: connect notes sharing tags
        for (let i = 0; i < notes.length; i++) {
          for (let j = i + 1; j < notes.length; j++) {
            const tagsA = new Set(notes[i].tags.map((t) => t.tagId));
            const tagsB = new Set(notes[j].tags.map((t) => t.tagId));
            const shared = [...tagsA].filter((t) => tagsB.has(t));

            if (shared.length > 0) {
              await prisma.knowledgeGraphEdge.upsert({
                where: {
                  fromNodeId_toNodeId_relationship: {
                    fromNodeId: `note-${notes[i].id}`,
                    toNodeId: `note-${notes[j].id}`,
                    relationship: 'related',
                  },
                },
                update: { weight: shared.length },
                create: {
                  fromNodeId: `note-${notes[i].id}`,
                  toNodeId: `note-${notes[j].id}`,
                  relationship: 'related',
                  weight: shared.length,
                },
              });
            }
          }
        }
      }
    }

    return NextResponse.json({ success: true, nodesCreated: notes.length });
  } catch (error) {
    if ((error as Error).message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Knowledge graph POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
