'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText, Upload, FolderOpen, MessageSquare, Search, Sparkles,
  Brain, Clock, ArrowRight, Plus, BarChart3, Zap, Network, Star,
  TrendingUp, Tag, Shield, Compass, BookOpen
} from 'lucide-react';
import { useAuthStore } from '@/lib/stores';
import { formatRelativeTime, truncate } from '@/lib/utils';

interface DashboardStats {
  totalNotes: number;
  totalDocuments: number;
  totalTags: number;
  totalProjects: number;
  totalConversations: number;
  totalSearches: number;
  totalAiQueries: number;
  notesByType: Array<{ type: string; count: number }>;
  topTags: Array<{ name: string; count: number }>;
}

interface RecentNote {
  id: string;
  title: string;
  content: string;
  type: string;
  updatedAt: string;
  tags: Array<{ tag: { name: string } }>;
  project: { name: string; color: string | null } | null;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentNotes, setRecentNotes] = useState<RecentNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then((r) => r.json())
      .then((data) => {
        setStats(data.stats);
        setRecentNotes(data.recentNotes || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const knowledgeScore = stats
    ? Math.min(100, stats.totalNotes * 3 + stats.totalAiQueries * 2)
    : 0;

  const statCards = stats ? [
    { label: 'Saved Notes',  value: stats.totalNotes,       icon: FileText,     color: '#8b5cf6', desc: 'Total indexed ideas' },
    { label: 'Documents',    value: stats.totalDocuments,    icon: Upload,       color: '#a78bfa', desc: 'PDFs & uploads processed' },
    { label: 'Workspaces',   value: stats.totalProjects,     icon: FolderOpen,   color: '#6d28d9', desc: 'Active context projects' },
    { label: 'AI Sessions',  value: stats.totalAiQueries,    icon: Sparkles,     color: '#fbbf24', desc: 'Queries & chat threads' },
  ] : [];

  return (
    <div style={{ padding: '36px 32px 64px', maxWidth: '1280px', margin: '0 auto' }}>
      
      {/* ── Dashboard Header ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
        flexWrap: 'wrap',
        gap: '16px',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        paddingBottom: '20px',
      }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            NEXUS ENGINE v1.2
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.03em', marginTop: '4px', color: '#f4f4f5' }}>
            {greeting()},{' '}
            <span style={{ background: 'linear-gradient(135deg, #a78bfa, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {user?.name || 'there'}
            </span>
          </h1>
        </div>

        {/* Quick Tools Header buttons */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Link href="/dashboard/notes/new" className="btn-primary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', fontSize: '13px' }}>
            <Plus size={14} /> New Note
          </Link>
          <Link href="/dashboard/chat" className="btn-secondary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', fontSize: '13px' }}>
            <MessageSquare size={14} /> Ask AI
          </Link>
        </div>
      </div>

      {/* ── Key Metrics Overview ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
        marginBottom: '32px',
      }}>
        {loading ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '120px', borderRadius: '16px' }} />
          ))
        ) : (
          statCards.map((card) => (
            <div
              key={card.label}
              style={{
                background: 'var(--color-bg-tertiary)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '16px',
                padding: '22px',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>{card.label}</span>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '9px',
                  background: `${card.color}14`, border: `1px solid ${card.color}25`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <card.icon size={15} color={card.color} />
                </div>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 850, letterSpacing: '-0.02em', color: '#f0f6ff', lineHeight: 1 }}>
                {card.value}
              </div>
              <p style={{ fontSize: '11px', color: '#475569', marginTop: '6px', marginBlockEnd: 0 }}>
                {card.desc}
              </p>
            </div>
          ))
        )}
      </div>

      {/* ── Two Column Main Grid Layout ── */}
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        
        {/* Left Column: Recent Notes list */}
        <div style={{ flex: '1 1 540px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <Clock size={14} color="#64748b" /> Recent Brain Records
              </h2>
              <Link href="/dashboard/notes" style={{
                fontSize: '13px', color: '#8b5cf6', textDecoration: 'none',
                display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500
              }}>
                Browse all <ArrowRight size={13} />
              </Link>
            </div>

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: '90px', borderRadius: '12px' }} />)}
              </div>
            ) : recentNotes.length === 0 ? (
              <div style={{
                background: 'var(--color-bg-tertiary)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '16px',
                padding: '56px 24px',
                textAlign: 'center',
              }}>
                <Brain size={32} color="#334155" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>Your knowledge repository is empty</h3>
                <p style={{ fontSize: '13px', color: '#475569', marginBottom: '20px' }}>
                  Create notes, drop links, or upload documents to query them using AI.
                </p>
                <Link href="/dashboard/notes/new" className="btn-primary" style={{ textDecoration: 'none', fontSize: '13px', padding: '8px 16px' }}>
                  <Plus size={14} /> Create First Note
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {recentNotes.map((note) => (
                  <Link
                    key={note.id}
                    href={`/dashboard/notes/${note.id}`}
                    style={{
                      background: 'var(--color-bg-tertiary)',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '14px',
                      padding: '18px 20px',
                      textDecoration: 'none',
                      display: 'block',
                      transition: 'all 0.18s ease',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = 'rgba(124,58,237,0.22)';
                      (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)';
                      (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{ fontSize: '14px', fontWeight: 650, color: '#f0f6ff', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {note.title || 'Untitled Note'}
                        </h3>
                        <p style={{ fontSize: '13px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBlockEnd: '8px' }}>
                          {truncate(note.content.replace(/[#*`]/g, ''), 120) || 'No text content.'}
                        </p>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={10} /> {formatRelativeTime(note.updatedAt)}
                          </span>
                          
                          {note.project && (
                            <span style={{ fontSize: '11px', color: '#475569', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              <FolderOpen size={10} /> {note.project.name}
                            </span>
                          )}

                          {note.tags.slice(0, 2).map((t) => (
                            <span key={t.tag.name} className="tag" style={{ fontSize: '10px', padding: '2px 6px' }}>
                              {t.tag.name}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div style={{
                        width: '24px', height: '24px', borderRadius: '6px',
                        background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#475569', flexShrink: 0, marginTop: '2px'
                      }}>
                        <ArrowRight size={12} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Guidance Widget */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.07), rgba(109,40,217,0.04))',
            border: '1px solid rgba(124,58,237,0.14)',
            borderRadius: '16px',
            padding: '20px 24px',
            display: 'flex',
            gap: '16px',
            alignItems: 'flex-start',
          }}>
            <Compass size={24} color="#8b5cf6" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <h4 style={{ fontSize: '13.5px', fontWeight: 650, color: '#f4f4f5', marginBottom: '4px' }}>
                Discover Brain Connections
              </h4>
              <p style={{ fontSize: '12.5px', color: '#a1a1aa', lineHeight: 1.5, margin: 0 }}>
                Nexus automatically extracts semantic keywords and maps linkages between your notes. Open the <Link href="/dashboard/graph" style={{ color: '#a78bfa', textDecoration: 'none', fontWeight: 500 }}>Knowledge Graph</Link> to inspect the cognitive connections visual model.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Overview Widgets */}
        <div style={{ flex: '0 0 320px', minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Knowledge Score */}
          {stats && (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Zap size={14} color="#fbbf24" />
                <span style={{ fontSize: '13px', fontWeight: 650, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Knowledge Index</span>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', marginBottom: '12px' }}>
                <span style={{ fontSize: '40px', fontWeight: 900, background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>
                  {knowledgeScore}
                </span>
                <span style={{ fontSize: '13px', color: '#475569', marginBottom: '5px', fontWeight: 500 }}>/ 100</span>
              </div>
              
              <div style={{ width: '100%', height: '6px', background: '#0f172a', borderRadius: '99px', overflow: 'hidden', marginBottom: '10px' }}>
                <div style={{ height: '100%', width: `${knowledgeScore}%`, background: 'linear-gradient(90deg, #fbbf24, #f59e0b)', borderRadius: '99px', transition: 'width 1s ease' }} />
              </div>
              
              <p style={{ fontSize: '11.5px', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                Score updates automatically as you feed content and request AI search answers.
              </p>
            </div>
          )}

          {/* Top Topics List */}
          {stats && stats.topTags.length > 0 && (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Tag size={14} color="#8b5cf6" />
                <span style={{ fontSize: '13px', fontWeight: 650, color: '#d4d4d8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Top Brain Topics</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {stats.topTags.map((tag) => (
                  <span
                    key={tag.name}
                    style={{
                      fontSize: '11px',
                      color: '#a78bfa',
                      background: 'rgba(124,58,237,0.08)',
                      border: '1px solid rgba(124,58,237,0.18)',
                      padding: '4px 10px',
                      borderRadius: '99px',
                      fontWeight: 500,
                    }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tools & Quick Links */}
          <div style={{
            background: 'var(--color-bg-tertiary)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Star size={14} color="#8b5cf6" />
              <span style={{ fontSize: '13px', fontWeight: 650, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Quick Tools</span>
            </div>
            
            {[
              { label: 'Knowledge Graph Map', href: '/dashboard/graph', icon: Network, color: '#8b5cf6' },
              { label: 'Generate Summary Briefing', href: '/dashboard/generate', icon: Sparkles, color: '#fbbf24' },
              { label: 'Analytics Dashboard',  href: '/dashboard/insights', icon: BarChart3, color: '#a78bfa' },
              { label: 'Upload PDF / Docs', href: '/dashboard/upload', icon: Upload, color: '#6d28d9' },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 10px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontSize: '13px',
                  color: '#94a3b8',
                  transition: 'all 0.15s ease',
                  marginBottom: '2px',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)';
                  (e.currentTarget as HTMLElement).style.color = '#f0f6ff';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                  (e.currentTarget as HTMLElement).style.color = '#94a3b8';
                }}
              >
                <link.icon size={14} color={link.color} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{link.label}</span>
                <ArrowRight size={11} style={{ opacity: 0.3 }} />
              </Link>
            ))}
          </div>

          {/* Stats Overview */}
          {stats && (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <TrendingUp size={14} color="#34d399" />
                <span style={{ fontSize: '13px', fontWeight: 650, color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.04em' }}>System Metrics</span>
              </div>
              
              {[
                { label: 'Total Tags Map',    value: stats.totalTags },
                { label: 'Saved Conversations', value: stats.totalConversations },
                { label: 'Semantic Queries',      value: stats.totalSearches },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <span style={{ fontSize: '12.5px', color: '#475569' }}>{label}</span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#cbd5e1' }}>{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
