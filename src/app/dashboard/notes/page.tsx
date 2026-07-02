'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, Search, FileText, Pin, Trash2, Clock, FolderOpen
} from 'lucide-react';
import { notesApi } from '@/lib/api';
import { formatRelativeTime, truncate } from '@/lib/utils';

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
  tags: Array<{ tag: { id: string; name: string } }>;
  project: { id: string; name: string; color: string | null } | null;
}

const noteTypeLabels: Record<string, string> = {
  NOTE: 'Note',
  DOCUMENT: 'Document',
  ARTICLE: 'Article',
  MEETING_NOTES: 'Meeting',
  BOOK_SUMMARY: 'Book Summary',
  RESEARCH: 'Research',
  JOURNAL: 'Journal',
  IDEA: 'Idea',
  LINK: 'Link',
  YOUTUBE: 'YouTube',
};

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);

  const loadNotes = async (pId: string | null) => {
    try {
      setLoading(true);
      const data = await notesApi.list({
        projectId: pId || undefined,
        type: typeFilter || undefined,
        sort: sortBy,
        search: search || undefined,
        limit: 50,
      });
      setNotes(data.notes as unknown as Note[]);
    } catch (error) {
      console.error('Failed to load notes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let pId: string | null = null;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      pId = params.get('projectId');
      setProjectId(pId);
    }
    loadNotes(pId);
  }, [typeFilter, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadNotes(projectId);
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirmDeleteId === id) {
      executeDelete(id);
    } else {
      setConfirmDeleteId(id);
    }
  };

  const executeDelete = async (id: string) => {
    try {
      await notesApi.delete(id);
      setNotes(notes.filter((n) => n.id !== id));
      setConfirmDeleteId(null);
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const handleTogglePin = async (id: string, isPinned: boolean, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await notesApi.update(id, { isPinned: !isPinned });
      setNotes(notes.map((n) => (n.id === id ? { ...n, isPinned: !isPinned } : n)));
    } catch (error) {
      console.error('Failed to toggle pin:', error);
    }
  };

  const pinnedNotes = notes.filter((n) => n.isPinned);
  const regularNotes = notes.filter((n) => !n.isPinned);

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '4px' }}>Notes</h1>
          <p style={{ fontSize: '13.5px', color: '#64748b' }}>
            {notes.length} items in your knowledge base
          </p>
        </div>
        <Link
          href="/dashboard/notes/new"
          className="btn-primary"
          style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', fontSize: '13.5px' }}
        >
          <Plus size={15} /> New Note
        </Link>
      </div>

      {/* ── Active Workspace Badge ── */}
      {projectId && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(124,58,237,0.08)',
          border: '1px solid rgba(124,58,237,0.18)',
          padding: '8px 12px',
          borderRadius: '10px',
          fontSize: '13px',
          color: '#a78bfa',
          marginBottom: '20px',
          width: 'fit-content',
        }}>
          <FolderOpen size={14} />
          <span>Active Workspace: <strong>{notes.find(n => n.project?.id === projectId)?.project?.name || 'Filtering Active Project'}</strong></span>
          <button
            onClick={() => {
              window.history.replaceState(null, '', '/dashboard/notes');
              setProjectId(null);
              loadNotes(null);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#a78bfa',
              marginLeft: '8px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
            }}
            title="Clear Workspace Filter"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Search & Filter Controls ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '28px',
        flexWrap: 'wrap',
      }}>
        {/* Search */}
        <form onSubmit={handleSearchSubmit} style={{ flex: '1 1 300px', position: 'relative' }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or content... (Enter to query)"
            style={{
              width: '100%',
              padding: '10px 14px 10px 40px',
              fontSize: '13.5px',
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '10px',
              color: '#f0f6ff',
              outline: 'none',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
            }}
          />
        </form>

        {/* Type Filter */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          style={{
            padding: '10px 16px',
            fontSize: '13.5px',
            background: 'var(--color-bg-tertiary)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '10px',
            color: '#cbd5e1',
            cursor: 'pointer',
            outline: 'none',
            minWidth: '140px',
          }}
        >
          <option value="">All Types</option>
          {Object.entries(noteTypeLabels).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>

        {/* Sorting */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: '10px 16px',
            fontSize: '13.5px',
            background: 'var(--color-bg-tertiary)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '10px',
            color: '#cbd5e1',
            cursor: 'pointer',
            outline: 'none',
            minWidth: '140px',
          }}
        >
          <option value="updatedAt">Last Updated</option>
          <option value="createdAt">Date Created</option>
          <option value="title">Title</option>
        </select>
      </div>

      {/* ── Notes View Grid ── */}
      {loading ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '16px',
        }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="skeleton" style={{ height: '160px', borderRadius: '14px' }} />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div style={{
          background: 'var(--color-bg-tertiary)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          padding: '80px 24px',
          textAlign: 'center',
          maxWidth: '500px',
          margin: '40px auto 0',
        }}>
          <FileText size={48} color="#334155" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>No notes found</h2>
          <p style={{ fontSize: '13.5px', color: '#475569', marginBottom: '24px', lineHeight: 1.5 }}>
            No records matched your filters. Create a new note to start building your second brain knowledge base.
          </p>
          <Link href="/dashboard/notes/new" className="btn-primary" style={{ textDecoration: 'none', padding: '10px 20px', inlineSize: 'fit-content' }}>
            <Plus size={15} /> Create Note
          </Link>
        </div>
      ) : (
        <>
          {/* Pinned Section */}
          {pinnedNotes.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{ fontSize: '12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Pin size={13} color="#8b5cf6" /> Pinned Notes
              </h2>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '16px',
              }}>
                {pinnedNotes.map((note) => (
                  <NoteListItemCard
                    key={note.id}
                    note={note}
                    onDeleteClick={handleDeleteClick}
                    onTogglePin={handleTogglePin}
                    isConfirmingDelete={confirmDeleteId === note.id}
                    onCancelDelete={() => setConfirmDeleteId(null)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Regular Section */}
          <div>
            {pinnedNotes.length > 0 && (
              <h2 style={{ fontSize: '12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
                All Notes
              </h2>
            )}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '16px',
            }}>
              {regularNotes.map((note) => (
                <NoteListItemCard
                  key={note.id}
                  note={note}
                  onDeleteClick={handleDeleteClick}
                  onTogglePin={handleTogglePin}
                  isConfirmingDelete={confirmDeleteId === note.id}
                  onCancelDelete={() => setConfirmDeleteId(null)}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Re-usable modern premium note card component with pure styles
function NoteListItemCard({
  note,
  onDeleteClick,
  onTogglePin,
  isConfirmingDelete,
  onCancelDelete,
}: {
  note: Note;
  onDeleteClick: (id: string, e: React.MouseEvent) => void;
  onTogglePin: (id: string, isPinned: boolean, e: React.MouseEvent) => void;
  isConfirmingDelete: boolean;
  onCancelDelete: (e: React.MouseEvent) => void;
}) {
  const label = noteTypeLabels[note.type] || 'Note';
  
  return (
    <Link
      href={`/dashboard/notes/${note.id}`}
      style={{
        background: 'var(--color-bg-tertiary)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '14px',
        padding: '18px 20px',
        textDecoration: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '180px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
      className="note-list-card-item"
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(124,58,237,0.22)';
        (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)';
        (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
      }}
    >
      <div>
        {/* Title row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '8px' }}>
          <h3 style={{ fontSize: '14.5px', fontWeight: 650, color: '#f0f6ff', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
            {note.title || 'Untitled Note'}
          </h3>
          <div style={{ display: 'flex', gap: '4px', flexShrink: 0, alignItems: 'center' }}>
            {!isConfirmingDelete && (
              <button
                onClick={(e) => onTogglePin(note.id, note.isPinned, e)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: note.isPinned ? '#a78bfa' : '#475569',
                  padding: '4px', borderRadius: '6px', display: 'flex', alignItems: 'center',
                  transition: 'color 0.15s',
                }}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                onMouseEnter={(e) => { if (!note.isPinned) e.currentTarget.style.color = '#94a3b8'; }}
                onMouseLeave={(e) => { if (!note.isPinned) e.currentTarget.style.color = '#475569'; }}
              >
                <Pin size={12} style={{ transform: note.isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={(e) => onDeleteClick(note.id, e)}
              style={{
                background: isConfirmingDelete ? 'rgba(239,68,68,0.12)' : 'none',
                border: isConfirmingDelete ? '1px solid rgba(239,68,68,0.25)' : 'none',
                cursor: 'pointer',
                color: isConfirmingDelete ? '#ef4444' : '#475569',
                padding: isConfirmingDelete ? '3px 6px' : '4px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '11px',
                fontWeight: 600,
                transition: 'all 0.15s',
              }}
              title={isConfirmingDelete ? "Click again to confirm delete" : "Delete note"}
              onMouseEnter={(e) => { if (!isConfirmingDelete) e.currentTarget.style.color = '#f87171'; }}
              onMouseLeave={(e) => { if (!isConfirmingDelete) e.currentTarget.style.color = '#475569'; }}
            >
              <Trash2 size={12} />
              {isConfirmingDelete && "Confirm"}
            </button>

            {isConfirmingDelete && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCancelDelete(e);
                }}
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                  color: '#94a3b8',
                  padding: '3px 6px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '11px',
                  fontWeight: 500,
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Snippet body */}
        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: '1.5', margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {truncate(note.content.replace(/[#*`\[\]]/g, ''), 150) || 'No additional content.'}
        </p>
      </div>

      {/* Footer Info Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.03)', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <span style={{
            fontSize: '10px',
            fontWeight: 650,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            padding: '3px 8px',
            borderRadius: '6px',
            background: 'rgba(255,255,255,0.04)',
            color: '#94a3b8',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            {label}
          </span>
          {note.project && (
            <span style={{ fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <FolderOpen size={11} /> {note.project.name}
            </span>
          )}
        </div>
        <span style={{ fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Clock size={11} /> {formatRelativeTime(note.updatedAt)}
        </span>
      </div>
    </Link>
  );
}
