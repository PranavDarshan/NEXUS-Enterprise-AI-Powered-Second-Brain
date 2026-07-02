import { create } from 'zustand';

// ============================================
// Auth Store
// ============================================

interface User {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

// ============================================
// UI Store
// ============================================

interface UIState {
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  activeView: string;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveView: (view: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  commandPaletteOpen: false,
  activeView: 'dashboard',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setActiveView: (view) => set({ activeView: view }),
}));

// ============================================
// Notes Store
// ============================================

interface Note {
  id: string;
  title: string;
  content: string;
  type: string;
  isPinned: boolean;
  isFavorite: boolean;
  wordCount: number;
  readingTime: number;
  createdAt: string;
  updatedAt: string;
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>;
  project: { id: string; name: string; color: string | null } | null;
}

interface NotesState {
  notes: Note[];
  activeNote: Note | null;
  isEditing: boolean;
  setNotes: (notes: Note[]) => void;
  setActiveNote: (note: Note | null) => void;
  setEditing: (editing: boolean) => void;
  addNote: (note: Note) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  removeNote: (id: string) => void;
}

export const useNotesStore = create<NotesState>((set) => ({
  notes: [],
  activeNote: null,
  isEditing: false,
  setNotes: (notes) => set({ notes }),
  setActiveNote: (note) => set({ activeNote: note }),
  setEditing: (editing) => set({ isEditing: editing }),
  addNote: (note) => set((state) => ({ notes: [note, ...state.notes] })),
  updateNote: (id, updates) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
      activeNote:
        state.activeNote?.id === id
          ? { ...state.activeNote, ...updates }
          : state.activeNote,
    })),
  removeNote: (id) =>
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== id),
      activeNote: state.activeNote?.id === id ? null : state.activeNote,
    })),
}));

// ============================================
// Search Store
// ============================================

interface SearchResult {
  id: string;
  type: 'note' | 'document';
  title: string;
  content: string;
  score: number;
}

interface SearchState {
  query: string;
  results: SearchResult[];
  isSearching: boolean;
  mode: 'hybrid' | 'semantic' | 'fulltext';
  setQuery: (query: string) => void;
  setResults: (results: SearchResult[]) => void;
  setSearching: (searching: boolean) => void;
  setMode: (mode: 'hybrid' | 'semantic' | 'fulltext') => void;
  clearSearch: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  query: '',
  results: [],
  isSearching: false,
  mode: 'hybrid',
  setQuery: (query) => set({ query }),
  setResults: (results) => set({ results }),
  setSearching: (isSearching) => set({ isSearching }),
  setMode: (mode) => set({ mode }),
  clearSearch: () => set({ query: '', results: [], isSearching: false }),
}));

// ============================================
// Chat Store
// ============================================

interface ChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
  sources?: Array<{ id: string; title: string; type: string; score: number }>;
}

interface ChatState {
  conversations: Array<{
    id: string;
    title: string | null;
    updatedAt: string;
    _count: { messages: number };
  }>;
  activeConversationId: string | null;
  messages: ChatMessage[];
  isLoading: boolean;
  setConversations: (conversations: ChatState['conversations']) => void;
  setActiveConversation: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  setLoading: (loading: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  isLoading: false,
  setConversations: (conversations) => set({ conversations }),
  setActiveConversation: (id) => set({ activeConversationId: id }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  setLoading: (isLoading) => set({ isLoading }),
}));
