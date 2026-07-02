'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Loader2, Tag } from 'lucide-react';
import { notesApi } from '@/lib/api';

const noteTypes = [
  { value: 'NOTE', label: 'Note' },
  { value: 'IDEA', label: 'Idea' },
  { value: 'RESEARCH', label: 'Research' },
  { value: 'ARTICLE', label: 'Article' },
  { value: 'MEETING_NOTES', label: 'Meeting Notes' },
  { value: 'BOOK_SUMMARY', label: 'Book Summary' },
  { value: 'JOURNAL', label: 'Journal' },
  { value: 'LINK', label: 'Link' },
  { value: 'YOUTUBE', label: 'YouTube' },
];

export default function NewNotePage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState('NOTE');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
      const data = await notesApi.create({
        title: title.trim(),
        content,
        type,
        tags: tagList.length > 0 ? tagList : undefined,
      });
      const note = data.note as { id: string };
      router.push(`/dashboard/notes/${note.id}`);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 56px)',
        background: 'var(--color-bg-primary)',
        animation: 'fadeIn 0.3s ease-out',
      }}
    >
      {/* ── Top Bar ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 24px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'var(--color-bg-secondary)',
        flexShrink: 0,
        gap: '12px',
      }}>
        {/* Left: back button */}
        <button
          onClick={() => router.back()}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'transparent', border: '1px solid transparent',
            color: '#71717a', fontSize: '13px', cursor: 'pointer',
            padding: '6px 10px', borderRadius: '8px',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#a1a1aa'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#71717a'; e.currentTarget.style.background = 'transparent'; }}
        >
          <ArrowLeft size={14} /> Back
        </button>

        {/* Center: breadcrumb */}
        <span style={{ fontSize: '13px', color: '#52525b', letterSpacing: '-0.01em' }}>
          New Note
        </span>

        {/* Right: type selector + save */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            style={{
              background: 'var(--color-bg-elevated)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '8px',
              color: '#a1a1aa',
              fontSize: '12.5px',
              padding: '6px 10px',
              cursor: 'pointer',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          >
            {noteTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 16px', borderRadius: '8px', fontSize: '13px',
              fontWeight: 500, cursor: saving ? 'not-allowed' : 'pointer',
              background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
              border: 'none', color: 'white',
              opacity: saving ? 0.7 : 1,
              boxShadow: '0 1px 4px rgba(124,58,237,0.30)',
              transition: 'opacity 0.2s, transform 0.15s',
            }}
            onMouseEnter={e => { if (!saving) e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = saving ? '0.7' : '1'; }}
          >
            {saving ? (
              <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Saving...</>
            ) : (
              <><Save size={13} /> Save Note</>
            )}
          </button>
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div style={{
          margin: '12px 24px 0',
          padding: '10px 14px',
          borderRadius: '8px',
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.18)',
          color: '#f87171',
          fontSize: '13px',
          display: 'flex', alignItems: 'center', gap: '8px',
          flexShrink: 0,
        }}>
          ⚠ {error}
        </div>
      )}

      {/* ── Editor Body ── */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '40px 32px 80px',
      }}>
        <div style={{ maxWidth: '760px', margin: '0 auto' }}>

          {/* Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            autoFocus
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '34px',
              fontWeight: 700,
              letterSpacing: '-0.04em',
              color: '#f4f4f5',
              lineHeight: 1.2,
              padding: 0,
              marginBottom: '16px',
              fontFamily: 'inherit',
            }}
          />

          {/* Tags row */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            marginBottom: '28px',
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
          }}>
            <Tag size={13} color="#52525b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Add tags, comma separated..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: '13px',
                color: '#71717a',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {/* Content */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing... Markdown is supported"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              lineHeight: 1.8,
              color: '#a1a1aa',
              resize: 'none',
              minHeight: '60vh',
              fontFamily: 'inherit',
            }}
          />
        </div>
      </div>

      {/* bottom keyboard hint */}
      <div style={{
        textAlign: 'center',
        padding: '8px',
        fontSize: '11px',
        color: '#3f3f46',
        borderTop: '1px solid rgba(255,255,255,0.03)',
        flexShrink: 0,
      }}>
        <kbd style={{ fontSize: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', padding: '1px 5px', borderRadius: '4px' }}>⌘S</kbd>{' '}
        to save
      </div>
    </div>
  );
}
