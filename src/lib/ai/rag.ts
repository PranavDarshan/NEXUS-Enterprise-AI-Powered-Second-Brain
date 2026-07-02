import prisma from '@/lib/db';
import { complete, prompts } from '@/lib/ai/groq';

// ============================================
// Chunking Service
// ============================================

export interface TextChunk {
  content: string;
  index: number;
  tokenCount: number;
  metadata?: Record<string, unknown>;
}

export function chunkText(
  text: string,
  maxChunkSize: number = 1000,
  overlap: number = 200
): TextChunk[] {
  const chunks: TextChunk[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  let currentChunk = '';
  let chunkIndex = 0;

  for (const sentence of sentences) {
    if ((currentChunk + ' ' + sentence).length > maxChunkSize && currentChunk) {
      chunks.push({
        content: currentChunk.trim(),
        index: chunkIndex,
        tokenCount: Math.ceil(currentChunk.length / 4),
      });
      chunkIndex++;

      // Apply overlap
      const words = currentChunk.split(' ');
      const overlapWords = words.slice(-Math.ceil(overlap / 5));
      currentChunk = overlapWords.join(' ') + ' ' + sentence;
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
    }
  }

  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      index: chunkIndex,
      tokenCount: Math.ceil(currentChunk.length / 4),
    });
  }

  return chunks;
}

// ============================================
// Indexing Pipeline (SQLite-compatible)
// ============================================

export async function indexContent(
  contentId: string,
  contentType: 'note' | 'document',
  text: string,
  title: string
): Promise<void> {
  // 1. Chunk the text and store for keyword retrieval
  const chunks = chunkText(text);

  for (const chunk of chunks) {
    await prisma.contentChunk.upsert({
      where: {
        // Use a composite approach - find by noteId/documentId + chunkIndex
        id: `${contentId}-${chunk.index}`,
      },
      update: {
        content: chunk.content,
        tokenCount: chunk.tokenCount,
      },
      create: {
        id: `${contentId}-${chunk.index}`,
        content: chunk.content,
        chunkIndex: chunk.index,
        tokenCount: chunk.tokenCount,
        ...(contentType === 'note' ? { noteId: contentId } : { documentId: contentId }),
      },
    });
  }

  // 2. Update search index for full-text search
  await prisma.searchIndex.upsert({
    where: {
      entityType_entityId: {
        entityType: contentType,
        entityId: contentId,
      },
    },
    update: {
      title,
      content: text.substring(0, 10000),
      updatedAt: new Date(),
    },
    create: {
      entityType: contentType,
      entityId: contentId,
      title,
      content: text.substring(0, 10000),
    },
  });
}

// ============================================
// AI Content Processing
// ============================================

export async function generateSummary(content: string): Promise<string> {
  const response = await complete({
    messages: prompts.summarize(content.substring(0, 4000)),
    maxTokens: 500,
    temperature: 0.3,
  });
  return response.content;
}

export async function autoTagContent(
  content: string,
  apiKeys?: { groqApiKey?: string; openaiApiKey?: string },
  model?: string
): Promise<{ tags: string[]; topics: string[]; category: string }> {
  try {
    const response = await complete({
      messages: prompts.autoTag(content),
      maxTokens: 300,
      temperature: 0.2,
      jsonMode: true,
      apiKeys,
      model,
    });
    return JSON.parse(response.content);
  } catch {
    return { tags: [], topics: [], category: 'uncategorized' };
  }
}

export async function extractConcepts(
  content: string
): Promise<{
  concepts: Array<{ name: string; type: string; description: string }>;
  relationships: Array<{ from: string; to: string; type: string }>;
}> {
  try {
    const response = await complete({
      messages: prompts.extractConcepts(content),
      maxTokens: 1000,
      temperature: 0.2,
      jsonMode: true,
    });
    return JSON.parse(response.content);
  } catch {
    return { concepts: [], relationships: [] };
  }
}

// ============================================
// Search (SQLite-compatible — keyword-based)
// ============================================

export interface SearchResult {
  id: string;
  type: 'note' | 'document';
  title: string;
  content: string;
  score: number;
  highlights?: string[];
}

/**
 * Keyword-based search using SQLite LIKE queries.
 * Searches title and content for all query terms.
 */
export async function semanticSearch(
  query: string,
  userId: string,
  limit: number = 10,
  apiKeys?: { groqApiKey?: string; openaiApiKey?: string }
): Promise<SearchResult[]> {
  try {
    // 1. Fetch all unique tags for the user
    const userTags = await prisma.tag.findMany({
      where: { userId },
      select: { name: true },
    });

    if (userTags.length === 0) {
      // Fallback if no tags exist
      return fullTextSearch(query, userId, limit);
    }

    const allTagNames = userTags.map((t) => t.name);

    // 2. Query AI to match tags against search query
    const systemPrompt = `You are a search query intelligence assistant. Given a user's search query and a list of database tags, select the tags that are semantically relevant/related to the search.
Return a JSON object containing the matched tags:
{
  "matchedTags": ["tag1", "tag2", ...]
}
Return an empty array if none of the database tags are relevant. Return ONLY valid JSON.`;

    const userPrompt = `Search Query: "${query}"\nAvailable Database Tags: ${JSON.stringify(allTagNames)}`;

    const response = await complete({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      maxTokens: 500,
      temperature: 0.2,
      jsonMode: true,
      apiKeys,
    });

    const parsed = JSON.parse(response.content);
    const matchedTags = Array.isArray(parsed?.matchedTags) ? parsed.matchedTags.map((t: string) => t.toLowerCase()) : [];

    if (matchedTags.length === 0) {
      // Fallback to text search if no tag matches
      return fullTextSearch(query, userId, limit);
    }

    // 3. Find notes associated with the matched tags
    const notes = await prisma.note.findMany({
      where: {
        userId,
        trashedAt: null,
        tags: {
          some: {
            tag: {
              name: { in: matchedTags },
            },
          },
        },
      },
      select: { id: true, title: true, content: true },
      take: limit,
    });

    // 4. Find documents associated with the matched tags
    const documents = await prisma.document.findMany({
      where: {
        userId,
        tags: {
          some: {
            tag: {
              name: { in: matchedTags },
            },
          },
        },
      },
      select: { id: true, title: true, extractedText: true },
      take: limit,
    });

    const results: SearchResult[] = [
      ...notes.map((n) => ({
        id: n.id,
        type: 'note' as const,
        title: n.title,
        content: n.content.substring(0, 500),
        score: 1.0,
      })),
      ...documents.map((d) => ({
        id: d.id,
        type: 'document' as const,
        title: d.title,
        content: (d.extractedText || '').substring(0, 500),
        score: 1.0,
      })),
    ];

    if (results.length === 0) {
      return fullTextSearch(query, userId, limit);
    }

    return results.slice(0, limit);
  } catch (err) {
    console.error('AI semantic tag search failed, falling back:', err);
    return fullTextSearch(query, userId, limit);
  }
}

export async function fullTextSearch(
  query: string,
  userId: string,
  limit: number = 20
): Promise<SearchResult[]> {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  // Search notes
  const notes = await prisma.note.findMany({
    where: {
      userId,
      trashedAt: null,
      OR: terms.map((term) => ({
        OR: [
          { title: { contains: term } },
          { content: { contains: term } },
        ],
      })),
    },
    select: { id: true, title: true, content: true },
    take: limit,
    orderBy: { updatedAt: 'desc' },
  });

  // Search documents
  const documents = await prisma.document.findMany({
    where: {
      userId,
      OR: terms.map((term) => ({
        OR: [
          { title: { contains: term } },
          { extractedText: { contains: term } },
        ],
      })),
    },
    select: { id: true, title: true, extractedText: true },
    take: limit,
    orderBy: { updatedAt: 'desc' },
  });

  const results: SearchResult[] = [
    ...notes.map((n) => {
      // Score: count how many terms appear
      const text = (n.title + ' ' + n.content).toLowerCase();
      const score = terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) / terms.length;
      return {
        id: n.id,
        type: 'note' as const,
        title: n.title,
        content: n.content.substring(0, 500),
        score,
      };
    }),
    ...documents.map((d) => {
      const text = (d.title + ' ' + (d.extractedText || '')).toLowerCase();
      const score = terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) / terms.length;
      return {
        id: d.id,
        type: 'document' as const,
        title: d.title,
        content: (d.extractedText || '').substring(0, 500),
        score,
      };
    }),
  ];

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export async function hybridSearch(
  query: string,
  userId: string,
  limit: number = 10,
  apiKeys?: { groqApiKey?: string; openaiApiKey?: string }
): Promise<SearchResult[]> {
  return semanticSearch(query, userId, limit, apiKeys);
}

// ============================================
// RAG - Retrieval Augmented Generation
// ============================================

export interface RagOptions {
  projectId?: string;
  scopedNoteIds?: string[];
}

export async function ragQuery(
  question: string,
  userId: string,
  apiKeys?: { groqApiKey?: string; openaiApiKey?: string },
  options?: RagOptions
): Promise<{ answer: string; sources: SearchResult[]; model: string }> {
  const hasProjectScope = !!options?.projectId;
  const hasNoteScope = !!(options?.scopedNoteIds && options.scopedNoteIds.length > 0);

  // 1. Generic pure chat response if no context notes or project selected
  if (!hasProjectScope && !hasNoteScope) {
    const response = await complete({
      messages: [
        {
          role: 'system',
          content: 'You are NEXUS, an AI knowledge assistant. Answer the user\'s question as a helpful assistant.',
        },
        {
          role: 'user',
          content: question,
        },
      ],
      maxTokens: 2000,
      temperature: 0.7,
      apiKeys,
    });
    return {
      answer: response.content,
      sources: [],
      model: response.model,
    };
  }

  // 2. Retrieve context under project or note scoping
  let searchResults: SearchResult[] = [];

  if (hasNoteScope) {
    // Context limited explicitly to selected notes
    const notes = await prisma.note.findMany({
      where: {
        id: { in: options!.scopedNoteIds },
        userId,
        trashedAt: null,
      },
      select: { id: true, title: true, content: true },
    });
    searchResults = notes.map((n) => ({
      id: n.id,
      type: 'note' as const,
      title: n.title,
      content: n.content,
      score: 1.0,
    }));
  } else if (hasProjectScope) {
    // Context limited to notes & documents under the selected project
    const terms = question.toLowerCase().split(/\s+/).filter(Boolean);

    const notes = await prisma.note.findMany({
      where: {
        userId,
        projectId: options!.projectId,
        trashedAt: null,
        OR: terms.map((term) => ({
          OR: [
            { title: { contains: term } },
            { content: { contains: term } },
          ],
        })),
      },
      select: { id: true, title: true, content: true },
      take: 5,
    });

    const documents = await prisma.document.findMany({
      where: {
        userId,
        projectId: options!.projectId,
        OR: terms.map((term) => ({
          OR: [
            { title: { contains: term } },
            { extractedText: { contains: term } },
          ],
        })),
      },
      select: { id: true, title: true, extractedText: true },
      take: 5,
    });

    searchResults = [
      ...notes.map((n) => {
        const text = (n.title + ' ' + n.content).toLowerCase();
        const score = terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) / (terms.length || 1);
        return {
          id: n.id,
          type: 'note' as const,
          title: n.title,
          content: n.content.substring(0, 500),
          score,
        };
      }),
      ...documents.map((d) => {
        const text = (d.title + ' ' + (d.extractedText || '')).toLowerCase();
        const score = terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) / (terms.length || 1);
        return {
          id: d.id,
          type: 'document' as const,
          title: d.title,
          content: (d.extractedText || '').substring(0, 500),
          score,
        };
      }),
    ].sort((a, b) => b.score - a.score).slice(0, 5);
  }

  // 3. Build context from search results
  const context = searchResults
    .map(
      (r, i) =>
        `[Source ${i + 1}: ${r.title}]\n${r.content}`
    )
    .join('\n\n---\n\n');

  // 4. Generate answer using RAG prompt
  const response = await complete({
    messages: prompts.rag(question, context),
    maxTokens: 2000,
    temperature: 0.5,
    apiKeys,
  });

  return {
    answer: response.content,
    sources: searchResults,
    model: response.model,
  };
}
