'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Send, Loader2, Sparkles, User, FileText, Brain, Plus,
  MessageSquare, Trash2, ChevronLeft, ChevronRight, History,
  ChevronDown, SlidersHorizontal, Layers
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiApi } from '@/lib/api';

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources?: Array<{ id: string; title: string; type: string; score: number }>;
  model?: string;
}

interface ConversationItem {
  id: string;
  title: string;
  updatedAt: string;
}

const suggestions = [
  "What have I learned recently?",
  "Summarize my notes about AI",
  "What are my most researched topics?",
  "Find connections between my ideas",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingActiveChat, setLoadingActiveChat] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  // Scoping context states
  const [projects, setProjects] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [showScopeDropdown, setShowScopeDropdown] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Fetch user projects
    fetch('/api/projects')
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .catch(console.error);

    // Fetch user notes (up to 100)
    fetch('/api/notes?limit=100')
      .then((r) => r.json())
      .then((data) => setNotes(data.notes || []))
      .catch(console.error);
  }, []);

  // Load chat conversations history
  const loadConversations = async () => {
    setLoadingHistory(true);
    try {
      const data = await aiApi.listConversations();
      // Format response to list items
      const list = (data.conversations || []).map((c: any) => ({
        id: c.id,
        title: c.title || 'Untitled Chat',
        updatedAt: c.updatedAt,
      }));
      setConversations(list);
    } catch (err) {
      console.error('Failed to load conversations history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Fetch single conversation messages when conversationId changes
  const selectConversation = async (id: string) => {
    setLoadingActiveChat(true);
    setConversationId(id);
    try {
      const data = await aiApi.getConversation(id);
      const conv = data.conversation as any;
      if (conv && conv.messages) {
        const msgs = conv.messages.map((m: any) => {
          let sources = undefined;
          if (m.metadata) {
            try {
              const meta = JSON.parse(m.metadata);
              sources = meta.sources;
            } catch {}
          }
          return {
            id: m.id,
            role: m.role,
            content: m.content,
            sources,
            model: m.model,
          };
        });
        setMessages(msgs);
      }
    } catch (err) {
      console.error('Failed to load conversation details:', err);
      setMessages([]);
    } finally {
      setLoadingActiveChat(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setConversationId(null);
    inputRef.current?.focus();
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirmingDeleteId !== id) {
      setConfirmingDeleteId(id);
      return;
    }
    try {
      await aiApi.deleteConversation(id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (conversationId === id) {
        handleNewChat();
      }
      setConfirmingDeleteId(null);
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMsg: Message = { id: `u-${Date.now()}`, role: 'USER', content: input.trim() };
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const data = await aiApi.chat({
        message: userMsg.content,
        conversationId: conversationId || undefined,
        projectId: selectedProjectId || undefined,
        scopedNoteIds: selectedNoteIds.length > 0 ? selectedNoteIds : undefined,
      });
      
      // If it's a new conversation, refresh the sidebar history
      if (!conversationId) {
        setConversationId(data.conversationId);
        loadConversations();
      }
      
      // Extract assistant response and sources
      setMessages((p) => [...p, {
        id: (data.message as { id: string }).id || `a-${Date.now()}`,
        role: 'ASSISTANT',
        content: (data.message as { content: string }).content,
        sources: data.sources as Message['sources'],
        model: (data.message as any).model,
      }]);
    } catch {
      setMessages((p) => [...p, {
        id: `e-${Date.now()}`,
        role: 'ASSISTANT',
        content: 'Error processing your request. Please try again.'
      }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0, background: 'var(--color-bg-primary)', overflow: 'hidden' }}>
      
      {/* ── Chat Sidebar (History List) ── */}
      <div
        className="chat-sidebar"
        style={{
          width: historyOpen ? '250px' : '0px',
          background: 'var(--color-bg-tertiary)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'all 0.25s ease-in-out',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {/* Sidebar Header */}
        <div style={{
          padding: '16px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          <button
            onClick={handleNewChat}
            className="btn-primary"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              textDecoration: 'none',
            }}
          >
            <Plus size={14} /> New Chat
          </button>
        </div>

        {/* Conversation List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 8px' }}>
          <p style={{
            fontSize: '10px',
            fontWeight: 700,
            color: '#475569',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            padding: '4px 8px 8px',
          }}>
            Recent Chats
          </p>

          {loadingHistory ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 8px' }}>
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="skeleton" style={{ height: '36px', borderRadius: '8px' }} />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div style={{ padding: '20px 10px', textAlign: 'center', color: '#475569', fontSize: '12px' }}>
              No chat history yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {conversations.map((conv) => {
                const isActive = conversationId === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => selectConversation(conv.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: isActive ? 'rgba(124,58,237,0.12)' : 'transparent',
                      borderLeft: isActive ? '3px solid #7c3aed' : '3px solid transparent',
                      transition: 'all 0.15s ease',
                    }}
                    className="conv-list-item"
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                      <MessageSquare size={13} color={isActive ? '#a78bfa' : '#52525b'} style={{ flexShrink: 0 }} />
                      <span style={{
                        fontSize: '12.5px',
                        color: isActive ? '#f0f6ff' : '#94a3b8',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontWeight: isActive ? 500 : 400,
                      }}>
                        {conv.title}
                      </span>
                    </div>
                    
                    {confirmingDeleteId === conv.id ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteConversation(conv.id, e);
                          }}
                          style={{
                            background: '#ef4444',
                            border: 'none',
                            borderRadius: '4px',
                            color: 'white',
                            fontSize: '9px',
                            fontWeight: 700,
                            padding: '2px 6px',
                            cursor: 'pointer',
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmingDeleteId(null);
                          }}
                          style={{
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: '4px',
                            color: '#a1a1aa',
                            fontSize: '9px',
                            padding: '2px 6px',
                            cursor: 'pointer',
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => handleDeleteConversation(conv.id, e)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#475569',
                          padding: '4px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        className="delete-conv-btn"
                        onMouseEnter={(e) => e.currentTarget.style.color = '#f87171'}
                        onMouseLeave={(e) => e.currentTarget.style.color = '#475569'}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Main Chat Area ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
        
        {/* Top Header Row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          background: 'var(--color-bg-primary)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setHistoryOpen(!historyOpen)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                cursor: 'pointer',
                color: '#94a3b8',
                padding: '6px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Toggle sidebar history"
            >
              <History size={15} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '8px',
                background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Brain size={14} color="white" />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#e2e8f0' }}>AI Assistant</div>
                <div style={{ fontSize: '11px', color: '#475569' }}>ChatGPT style saved query sessions</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', position: 'relative' }}>
            {/* Scoping Indicator pill */}
            <div style={{
              fontSize: '11px',
              color: selectedNoteIds.length > 0
                ? '#c4b5fd'
                : selectedProjectId
                  ? '#a78bfa'
                  : '#71717a',
              background: selectedNoteIds.length > 0 || selectedProjectId
                ? 'rgba(124,58,237,0.08)'
                : 'rgba(255,255,255,0.02)',
              border: '1px solid',
              borderColor: selectedNoteIds.length > 0 || selectedProjectId
                ? 'rgba(124,58,237,0.18)'
                : 'rgba(255,255,255,0.05)',
              padding: '4px 10px',
              borderRadius: '99px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}>
              <SlidersHorizontal size={11} />
              {selectedNoteIds.length > 0
                ? `Scoped: ${selectedNoteIds.length} Note(s)`
                : selectedProjectId
                  ? `Scoped: ${projects.find((p) => p.id === selectedProjectId)?.name || 'Project'}`
                  : 'Generic Mode (No Context)'}
            </div>

            {/* Scope Trigger button */}
            <button
              onClick={() => setShowScopeDropdown(!showScopeDropdown)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: showScopeDropdown ? 'rgba(124,58,237,0.12)' : 'rgba(255,255,255,0.04)',
                border: '1px solid',
                borderColor: showScopeDropdown ? 'rgba(124,58,237,0.22)' : 'rgba(255,255,255,0.07)',
                color: '#e2e8f0',
                fontSize: '12px',
                cursor: 'pointer',
                fontWeight: 500,
                transition: 'all 0.15s',
              }}
            >
              Configure Scope <ChevronDown size={12} />
            </button>

            {/* Floating Dropdown Panel */}
            {showScopeDropdown && (
              <div style={{
                position: 'absolute',
                top: '38px',
                right: 0,
                width: '320px',
                background: 'rgba(12,12,15,0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                padding: '16px',
                boxShadow: 'var(--shadow-xl), var(--shadow-glow-sm)',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}>
                <div>
                  <h4 style={{ fontSize: '11px', fontWeight: 700, color: '#f4f4f5', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Project Context Scope
                  </h4>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value);
                      setSelectedNoteIds([]); // Clear specific notes scope to avoid conflicting filters
                    }}
                    style={{
                      width: '100%',
                      background: 'var(--color-bg-elevated)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '8px',
                      color: '#cbd5e1',
                      fontSize: '12.5px',
                      padding: '8px 10px',
                      outline: 'none',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <option value="">-- No Project Scope (Generic Mode) --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <h4 style={{ fontSize: '11px', fontWeight: 700, color: '#f4f4f5', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Specific Notes Context Scope
                    </h4>
                    {selectedNoteIds.length > 0 && (
                      <button
                        onClick={() => setSelectedNoteIds([])}
                        style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '10.5px', cursor: 'pointer', padding: 0 }}
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div style={{
                    maxHeight: '130px',
                    overflowY: 'auto',
                    border: '1px solid rgba(255,255,255,0.05)',
                    borderRadius: '8px',
                    padding: '8px',
                    background: 'rgba(0,0,0,0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}>
                    {notes.length === 0 ? (
                      <div style={{ padding: '12px', textAlign: 'center', color: '#52525b', fontSize: '11px' }}>
                        No notes found to scope.
                      </div>
                    ) : (
                      notes.map((note) => {
                        const isChecked = selectedNoteIds.includes(note.id);
                        return (
                          <label
                            key={note.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '12px',
                              color: isChecked ? '#cbd5e1' : '#71717a',
                              cursor: 'pointer',
                              userSelect: 'none',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              transition: 'all 0.1s',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setSelectedProjectId(''); // Clear project scope to avoid conflict
                                if (isChecked) {
                                  setSelectedNoteIds(selectedNoteIds.filter((id) => id !== note.id));
                                } else {
                                  setSelectedNoteIds([...selectedNoteIds, note.id]);
                                }
                              }}
                              style={{
                                width: '13px',
                                height: '13px',
                                accentColor: '#8b5cf6',
                                cursor: 'pointer',
                              }}
                            />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {note.title}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                  <button
                    onClick={() => setShowScopeDropdown(false)}
                    style={{
                      background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                      border: 'none',
                      color: 'white',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      padding: '5px 12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Apply Filter
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={handleNewChat}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.07)',
                color: '#94a3b8',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              <Plus size={13} /> Clear Board
            </button>
          </div>
        </div>

        {/* Message Log */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          background: 'var(--color-bg-primary)',
        }}>
          {loadingActiveChat ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
              <Loader2 size={24} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ fontSize: '13px', color: '#475569' }}>Loading conversation history...</p>
            </div>
          ) : messages.length === 0 ? (
            <div style={{ margin: 'auto', width: '100%', maxWidth: '560px', textAlign: 'center', padding: '40px 16px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '18px',
                background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
                boxShadow: '0 8px 24px rgba(124,58,237,0.20)',
                animation: 'float 4s ease-in-out infinite',
              }}>
                <Sparkles size={24} color="white" />
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '6px', letterSpacing: '-0.02em', color: '#e2e8f0' }}>
                Chat with your Second Brain
              </h2>
              <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: '1.6', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
                Ask questions from documents, retrieve summaries, and discover connections in your saved notes database.
              </p>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px', maxWidth: '480px', margin: '0 auto' }}>
                {suggestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => { setInput(q); inputRef.current?.focus(); }}
                    style={{
                      padding: '12px 14px', borderRadius: '10px', textAlign: 'left',
                      background: 'var(--color-bg-tertiary)', border: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer', color: '#cbd5e1', fontSize: '12.5px', lineHeight: '1.4',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.22)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}
                  >
                    <MessageSquare size={13} color="#a78bfa" style={{ marginBottom: '6px', display: 'block' }} />
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} style={{ maxWidth: '720px', width: '100%', margin: '0 auto', animation: 'fadeIn 0.25s ease-out' }}>
                {msg.role === 'USER' ? (
                  <div style={{
                    background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.14)',
                    borderRadius: '12px', padding: '12px 16px', display: 'flex', gap: '10px', alignItems: 'flex-start',
                  }}>
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '6px', flexShrink: 0,
                      background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <User size={13} color="#94a3b8" />
                    </div>
                    <p style={{ fontSize: '13.5px', lineHeight: '1.6', margin: 0, color: '#f0f6ff', paddingTop: '2px' }}>{msg.content}</p>
                  </div>
                ) : (
                  <div style={{ padding: '4px 0 8px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '6px', flexShrink: 0,
                      background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(124,58,237,0.20)',
                    }}>
                      <Sparkles size={12} color="white" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="markdown-content" style={{ fontSize: '13.5px', lineHeight: '1.7', color: '#cbd5e1' }}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                      
                      {msg.model && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#71717a', marginTop: '6px', background: 'rgba(255,255,255,0.03)', padding: '2px 6px', borderRadius: '4px' }}>
                          <Brain size={10} color="#8b5cf6" /> {msg.model === 'local-mock-ai' ? 'Local Mock AI' : msg.model === 'cached' ? 'Cached Result' : msg.model}
                        </div>
                      )}
                      
                      {/* Source Notes citation */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                          <p style={{ fontSize: '9px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                            Sources Citations
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {msg.sources.map((s) => (
                              <a
                                key={s.id}
                                href={`/dashboard/notes/${s.id}`}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                                  fontSize: '11px', color: '#a78bfa',
                                  background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.12)',
                                  padding: '4px 10px', borderRadius: '99px', textDecoration: 'none',
                                  transition: 'all 0.15s',
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.35)'; e.currentTarget.style.background = 'rgba(124,58,237,0.14)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.12)'; e.currentTarget.style.background = 'rgba(124,58,237,0.06)'; }}
                              >
                                <FileText size={10} /> {s.title}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div style={{ maxWidth: '720px', margin: '0 auto', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#475569' }}>
                <div style={{
                  width: '24px', height: '24px', borderRadius: '6px', flexShrink: 0,
                  background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Sparkles size={12} color="white" />
                </div>
                <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: '12.5px' }}>Thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div style={{
          padding: '12px 20px 16px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          background: 'rgba(2,8,23,0.92)',
          backdropFilter: 'blur(12px)',
          flexShrink: 0,
        }}>
          <form onSubmit={handleSubmit} style={{ maxWidth: '720px', margin: '0 auto', position: 'relative' }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your knowledge base... (Enter to send)"
              rows={1}
              disabled={loading}
              style={{
                width: '100%', background: 'var(--color-bg-elevated)',
                border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px',
                padding: '12px 50px 12px 14px', fontSize: '13.5px', color: '#f0f6ff',
                outline: 'none', resize: 'none', fontFamily: 'inherit',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = '#8b5cf6'; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                position: 'absolute', right: '9px', top: '50%', transform: 'translateY(-50%)',
                width: '28px', height: '28px', borderRadius: '8px',
                background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                opacity: (loading || !input.trim()) ? 0.35 : 1, transition: 'opacity 0.2s',
                boxShadow: '0 2px 8px rgba(124,58,237,0.30)',
              }}
            >
              <Send size={12} color="white" />
            </button>
          </form>
          <p style={{ textAlign: 'center', fontSize: '10.5px', color: '#475569', marginTop: '6px' }}>
            NEXUS references your personal knowledge base to answer questions
          </p>
        </div>
      </div>
      
      {/* Responsiveness Helper */}
      <style>{`
        @media (max-width: 768px) {
          .chat-sidebar {
            position: fixed;
            top: 52px;
            bottom: 0;
            left: 0;
            z-index: 40;
            width: ${historyOpen ? '250px' : '0px'} !important;
            box-shadow: ${historyOpen ? '8px 0 24px rgba(0,0,0,0.5)' : 'none'} !important;
          }
        }
      `}</style>
    </div>
  );
}
