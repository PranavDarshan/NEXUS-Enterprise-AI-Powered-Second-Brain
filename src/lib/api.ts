// ============================================
// NEXUS API Client
// ============================================

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (typeof window !== 'undefined') {
    const groqKey = localStorage.getItem('nexus_groq_api_key');
    const openaiKey = localStorage.getItem('nexus_openai_api_key');
    if (groqKey) headers['x-groq-api-key'] = groqKey;
    if (openaiKey) headers['x-openai-api-key'] = openaiKey;
  }

  const response = await fetch(url, {
    headers,
    ...options,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(data.error || 'Request failed', response.status);
  }

  return response.json();
}

// ============================================
// Auth API
// ============================================

export const authApi = {
  register: (data: { email: string; password: string; name?: string }) =>
    apiRequest<{ user: Record<string, unknown> }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    apiRequest<{ user: Record<string, unknown> }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    apiRequest<{ success: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () =>
    apiRequest<{ user: Record<string, unknown> | null }>('/api/auth/me'),
};

// ============================================
// Notes API
// ============================================

export const notesApi = {
  list: (params?: {
    projectId?: string;
    type?: string;
    tag?: string;
    sort?: string;
    order?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) searchParams.set(key, String(value));
      });
    }
    return apiRequest<{
      notes: Record<string, unknown>[];
      pagination: Record<string, unknown>;
    }>(`/api/notes?${searchParams}`);
  },

  get: (id: string) =>
    apiRequest<{ note: Record<string, unknown> }>(`/api/notes/${id}`),

  create: (data: {
    title: string;
    content?: string;
    type?: string;
    projectId?: string;
    tags?: string[];
  }) =>
    apiRequest<{ note: Record<string, unknown> }>('/api/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (
    id: string,
    data: Partial<{
      title: string;
      content: string;
      type: string;
      isPinned: boolean;
      isFavorite: boolean;
      projectId: string | null;
    }>
  ) =>
    apiRequest<{ note: Record<string, unknown> }>(`/api/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiRequest<{ success: boolean }>(`/api/notes/${id}`, { method: 'DELETE' }),
};

// ============================================
// Projects API
// ============================================

export const projectsApi = {
  list: () =>
    apiRequest<{ projects: Record<string, unknown>[] }>('/api/projects'),

  create: (data: {
    name: string;
    description?: string;
    type?: string;
    icon?: string;
    color?: string;
  }) =>
    apiRequest<{ project: Record<string, unknown> }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ============================================
// Search API
// ============================================

export const searchApi = {
  search: (query: string, mode: string = 'hybrid', limit: number = 20) =>
    apiRequest<{
      results: Array<{
        id: string;
        type: string;
        title: string;
        content: string;
        score: number;
      }>;
    }>(`/api/search?q=${encodeURIComponent(query)}&mode=${mode}&limit=${limit}`),
};

// ============================================
// AI API
// ============================================

export const aiApi = {
  chat: (data: {
    message: string;
    conversationId?: string;
    projectId?: string;
    type?: string;
    scopedNoteIds?: string[];
  }) =>
    apiRequest<{
      conversationId: string;
      message: Record<string, unknown>;
      sources: Array<Record<string, unknown>>;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  listConversations: (projectId?: string) => {
    const params = projectId ? `?projectId=${projectId}` : '';
    return apiRequest<{ conversations: Record<string, unknown>[] }>(
      `/api/ai/chat${params}`
    );
  },

  getConversation: (id: string) =>
    apiRequest<{ conversation: Record<string, unknown> }>(`/api/ai/chat/${id}`),

  deleteConversation: (id: string) =>
    apiRequest<{ success: boolean }>(`/api/ai/chat/${id}`, {
      method: 'DELETE',
    }),

  generate: (data: { type: string; topic: string; context?: string }) =>
    apiRequest<{
      content: string;
      model: string;
      sources: Array<Record<string, unknown>>;
    }>('/api/ai/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ============================================
// Knowledge Graph API
// ============================================

export const graphApi = {
  get: (limit?: number) =>
    apiRequest<{
      nodes: Array<{
        id: string;
        label: string;
        type: string;
        metadata: Record<string, unknown>;
      }>;
      edges: Array<{
        id: string;
        source: string;
        target: string;
        relationship: string;
        weight: number;
      }>;
    }>(`/api/knowledge-graph${limit ? `?limit=${limit}` : ''}`),

  build: () =>
    apiRequest<{ success: boolean; nodesCreated: number }>(
      '/api/knowledge-graph',
      { method: 'POST' }
    ),
};

// ============================================
// Dashboard API
// ============================================

export const dashboardApi = {
  stats: () =>
    apiRequest<{ stats: Record<string, unknown> }>('/api/dashboard/stats'),
  briefing: () =>
    apiRequest<{ briefing: Record<string, unknown> }>('/api/dashboard/briefing'),
};
