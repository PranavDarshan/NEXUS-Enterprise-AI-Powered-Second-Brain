'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Save, Loader2, Tag, Clock, BookOpen, Edit3, Eye, Trash2, Link as LinkIcon
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { notesApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';

interface NoteDetail {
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
  tags: Array<{ tag: { id: string; name: string } }>;
  project: { id: string; name: string; color: string | null } | null;
  backlinksFrom: Array<{ toNote: { id: string; title: string } }>;
  backlinksTo: Array<{ fromNote: { id: string; title: string } }>;
  parent: { id: string; title: string } | null;
  children: Array<{ id: string; title: string }>;
}

export default function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [note, setNote] = useState<NoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const loadNote = async () => {
    try {
      const data = await notesApi.get(id);
      const n = data.note as unknown as NoteDetail;
      setNote(n);
      setTitle(n.title);
      setContent(n.content);
    } catch {
      router.push('/dashboard/notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNote();
  }, [id]);

  const handleSave = async () => {
    if (!note) return;
    setSaving(true);
    try {
      const data = await notesApi.update(note.id, { title, content });
      setNote({ ...note, ...(data.note as unknown as NoteDetail) });
      setEditing(false);
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!note) return;
    try {
      await notesApi.delete(note.id);
      router.push('/dashboard/notes');
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      setEditing(false);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
      }
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <Loader2 size={24} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!note) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }} onKeyDown={handleKeyDown}>
      
      {/* ── Top Bar Controls ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 28px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'var(--color-bg-primary)',
        flexShrink: 0,
      }}>
        <button
          onClick={() => router.push('/dashboard/notes')}
          className="btn-secondary"
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '7px 12px', fontSize: '13px', textDecoration: 'none', cursor: 'pointer',
          }}
        >
          <ArrowLeft size={14} /> Back to Notes
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setEditing(!editing)}
            className="btn-secondary"
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 12px', fontSize: '13px', cursor: 'pointer',
              borderColor: editing ? 'rgba(124,58,237,0.28)' : 'rgba(255,255,255,0.08)',
              color: editing ? '#a78bfa' : '#cbd5e1',
            }}
          >
            {editing ? (
              <><Eye size={14} /> Preview</>
            ) : (
              <><Edit3 size={14} /> Edit Note</>
            )}
          </button>

          {editing && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '7px 14px', fontSize: '13px', cursor: 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? (
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
              ) : (
                <Save size={14} />
              )}
              Save
            </button>
          )}

          {showConfirmDelete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 600 }}>Confirm delete?</span>
              <button
                onClick={handleDelete}
                className="btn-primary"
                style={{
                  background: '#ef4444',
                  borderColor: '#dc2626',
                  padding: '6px 12px',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                Yes, Delete
              </button>
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="btn-secondary"
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirmDelete(true)}
              style={{
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.15)',
                color: '#ef4444',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
              title="Delete note"
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ── Content Body Container ── */}
      <div style={{ flex: 1, padding: '32px 28px', maxWidth: '820px', width: '100%', margin: '0 auto' }}>
        <div style={{
          background: 'var(--color-bg-tertiary)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '36px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.2)',
        }}>
          {/* Metadata info */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', fontSize: '12.5px', color: '#64748b', marginBottom: '20px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Clock size={13} /> Saved {formatRelativeTime(note.updatedAt)}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <BookOpen size={13} /> {note.readingTime} min read
            </span>
            <span>{note.wordCount} words</span>
            {note.project && (
              <span style={{ background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '5px', color: '#94a3b8' }}>
                Project: {note.project.name}
              </span>
            )}
          </div>

          {/* Title Editor / Display */}
          {editing ? (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              style={{
                width: '100%',
                fontSize: '28px',
                fontWeight: 800,
                color: '#f0f6ff',
                background: 'transparent',
                border: 'none',
                borderBottom: '1px solid rgba(255,255,255,0.1)',
                paddingBottom: '8px',
                marginBottom: '20px',
                outline: 'none',
                fontFamily: 'inherit',
                letterSpacing: '-0.02em',
              }}
              autoFocus
            />
          ) : (
            <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#f0f6ff', letterSpacing: '-0.03em', marginBottom: '20px', lineHeight: 1.25 }}>
              {note.title || 'Untitled Note'}
            </h1>
          )}

          {/* Tags */}
          {note.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '28px' }}>
              <Tag size={13} color="#475569" />
              {note.tags.map((t) => (
                <span key={t.tag.id} className="tag" style={{ fontSize: '11px' }}>
                  {t.tag.name}
                </span>
              ))}
            </div>
          )}

          {/* Content Editor / Display */}
          {editing ? (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your thoughts, ideas, or drop reference links..."
              style={{
                width: '100%',
                minHeight: '380px',
                fontSize: '14.5px',
                lineHeight: 1.65,
                color: '#cbd5e1',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
          ) : (
            <div className="markdown-content" style={{ fontSize: '14.5px', lineHeight: 1.75, color: '#cbd5e1' }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {note.content || '*No content yet. Click Edit to start writing.*'}
              </ReactMarkdown>
            </div>
          )}

          {/* Backlinks */}
          {(note.backlinksTo.length > 0 || note.backlinksFrom.length > 0) && (
            <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <LinkIcon size={14} /> Linked Brain Connections
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {[...note.backlinksTo, ...note.backlinksFrom].map((link, idx) => {
                  const linked = 'fromNote' in link ? link.fromNote : link.toNote;
                  return (
                    <a
                      key={`${linked.id}-${idx}`}
                      href={`/dashboard/notes/${linked.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        fontSize: '13px',
                        color: '#a78bfa',
                        textDecoration: 'none',
                        transition: 'color 0.15s',
                        width: 'fit-content',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#c4b5fd'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#a78bfa'; }}
                    >
                      • {linked.title}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
