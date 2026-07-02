'use client';

import { useState } from 'react';
import {
  Search as SearchIcon,
  FileText,
  File,
  Loader2,
  Zap,
  Brain,
} from 'lucide-react';
import Link from 'next/link';
import { searchApi } from '@/lib/api';
import { truncate } from '@/lib/utils';

interface SearchResult {
  id: string;
  type: 'note' | 'document';
  title: string;
  content: string;
  score: number;
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [mode, setMode] = useState<'hybrid' | 'semantic' | 'fulltext'>('hybrid');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);

    try {
      const data = await searchApi.search(query, mode);
      setResults(data.results as SearchResult[]);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = async (suggestion: string) => {
    setQuery(suggestion);
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchApi.search(suggestion, 'hybrid');
      setResults(data.results as SearchResult[]);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '40px 28px 80px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
      
      {/* Brain Icon / Header */}
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
          boxShadow: '0 8px 24px rgba(124,58,237,0.28)',
        }}>
          <Brain size={24} color="#ffffff" />
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '6px' }}>
          Semantic Brain Search
        </h1>
        <p style={{ fontSize: '13.5px', color: '#64748b' }}>
          Query your knowledge base by meaning, context, or keyword matches
        </p>
      </div>

      {/* Search form box */}
      <form onSubmit={handleSearch} style={{ position: 'relative', marginBottom: '20px' }}>
        <SearchIcon size={18} color="#64748b" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask a question or describe a concept..."
          style={{
            width: '100%',
            padding: '16px 120px 16px 48px',
            fontSize: '14.5px',
            background: 'var(--color-bg-tertiary)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            color: '#f0f6ff',
            outline: 'none',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
            transition: 'border-color 0.15s ease',
          }}
          autoFocus
          onFocus={(e) => e.currentTarget.style.borderColor = 'rgba(124,58,237,0.35)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
        />
        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
          style={{
            position: 'absolute',
            right: '8px',
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 16px',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          {loading ? (
            <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
          ) : (
            <SearchIcon size={13} />
          )}
          Query
        </button>
      </form>

      {/* Tabs / Mode selector */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
        {[
          { value: 'hybrid' as const, label: 'Hybrid Search', icon: Zap },
          { value: 'semantic' as const, label: 'Semantic AI', icon: Brain },
          { value: 'fulltext' as const, label: 'Keyword Match', icon: FileText },
        ].map(({ value, label, icon: Icon }) => {
          const isActive = mode === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                fontSize: '12.5px',
                fontWeight: 600,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: isActive ? 'rgba(124,58,237,0.22)' : 'transparent',
                background: isActive ? 'rgba(124,58,237,0.08)' : 'none',
                color: isActive ? '#a78bfa' : '#71717a',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.color = '#cbd5e1';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.color = '#64748b';
              }}
            >
              <Icon size={12} />
              {label}
            </button>
          );
        })}
      </div>

      {/* Results area */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '90px', borderRadius: '12px' }} />
          ))}
        </div>
      ) : searched && results.length === 0 ? (
        <div style={{
          background: 'var(--color-bg-tertiary)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '48px 24px',
          textAlign: 'center',
        }}>
          <SearchIcon size={32} color="#334155" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '4px' }}>No matches found</h3>
          <p style={{ fontSize: '13px', color: '#475569', margin: 0 }}>
            Try adjusting your search query terms or using semantic mode
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {results.map((result) => (
            <Link
              key={result.id}
              href={`/dashboard/notes/${result.id}`}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
                background: 'var(--color-bg-tertiary)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '12px',
                padding: '16px 20px',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(124,58,237,0.22)';
                e.currentTarget.style.transform = 'translateX(2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.transform = 'translateX(0)';
              }}
            >
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: result.type === 'note' ? 'rgba(124,58,237,0.10)' : 'rgba(109,40,217,0.10)',
                color: result.type === 'note' ? '#a78bfa' : '#8b5cf6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                {result.type === 'note' ? <FileText size={14} /> : <File size={14} />}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 650, color: '#f0f6ff', margin: 0 }}>
                    {result.title}
                  </h3>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    color: '#94a3b8',
                    padding: '2px 6px',
                    borderRadius: '4px',
                  }}>
                    {Math.round(result.score * 100)}% match
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#64748b', margin: 0, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {truncate(result.content.replace(/[#*`]/g, ''), 180)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Suggested Searches */}
      {!searched && (
        <div style={{ marginTop: '48px', textAlign: 'center' }}>
          <p style={{ fontSize: '12.5px', color: '#475569', marginBottom: '14px' }}>Try exploring topics like:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
            {[
              'AI startup ideas',
              'Things I learned from books',
              'Marketing strategies',
              'Productivity tips',
              'Research notes',
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => handleSuggestionClick(suggestion)}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: '#94a3b8',
                  padding: '6px 12px',
                  borderRadius: '16px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(124,58,237,0.22)';
                  e.currentTarget.style.background = 'rgba(124,58,237,0.05)';
                  e.currentTarget.style.color = '#a78bfa';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.color = '#a1a1aa';
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
