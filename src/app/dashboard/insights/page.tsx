'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3, TrendingUp, FileText, Search, MessageSquare, Tag,
  Lightbulb, Loader2, Calendar, ShieldCheck, Zap, ArrowRight, Brain, Clock
} from 'lucide-react';
import Link from 'next/link';

interface Stats {
  totalNotes: number;
  totalDocuments: number;
  totalTags: number;
  totalProjects: number;
  totalSearches: number;
  totalAiQueries: number;
  notesByType: Array<{ type: string; count: number }>;
  topTags: Array<{ name: string; count: number }>;
}

interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
  metadata?: string;
}

interface RecentNote {
  id: string;
  title: string;
  type: string;
  updatedAt: string;
  wordCount: number;
}

export default function InsightsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentNotes, setRecentNotes] = useState<RecentNote[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then((r) => r.json())
      .then((data) => {
        setStats(data.stats);
        setRecentNotes(data.recentNotes || []);
        setRecentActivity(data.recentActivity || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <Loader2 size={24} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!stats) return null;

  const totalContent = stats.totalNotes + stats.totalDocuments;

  // Determine user cognitive archetype/profile based on note distribution
  const getArchetype = () => {
    if (totalContent === 0) return { title: 'Fresh Catalyst', desc: 'Starting your personal knowledge repository. Begin creating notes or uploading documents to trace cognitive patterns.' };
    const counts = stats.notesByType.reduce((acc, curr) => {
      acc[curr.type] = curr.count;
      return acc;
    }, {} as Record<string, number>);

    const maxType = Object.keys(counts).reduce((a, b) => (counts[a] || 0) > (counts[b] || 0) ? a : b, 'NOTE');

    switch (maxType) {
      case 'RESEARCH':
        return { title: 'Deep Academic', desc: 'Your focus is heavily geared toward research, structured synthesis, and evidence gathering.' };
      case 'IDEA':
        return { title: 'Creative Visionary', desc: 'You write mostly short concepts, flashes of innovation, and future prospects.' };
      case 'MEETING_NOTES':
        return { title: 'Collaborative Coordinator', desc: 'You focus on execution, documenting meetings, and actionable items.' };
      default:
        return { title: 'Synthesized Polymath', desc: 'You maintain a balanced repository of documents, standard notes, and connected topics.' };
    }
  };

  const archetype = getArchetype();

  // Simple relative time formatter
  const getRelativeTime = (dateStr: string) => {
    try {
      const now = new Date();
      const past = new Date(dateStr);
      const diffMs = now.getTime() - past.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 6000);
      
      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${Math.floor(diffMins / 60)}h ago`;
      return past.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <div className="page-wrapper animate-fade-in" style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px' }}>
      
      {/* ── Page Header ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '28px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            marginBottom: '4px',
            color: '#fafafa',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <BarChart3 size={24} color="#8b5cf6" /> Insights & Intelligence
          </h1>
          <p style={{ fontSize: '13.5px', color: '#71717a' }}>Analyzing note categorization, topic velocity, and cognitive footprint</p>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(124, 58, 237, 0.06)',
          border: '1px solid rgba(124, 58, 237, 0.15)',
          padding: '6px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#c4b5fd'
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: '#22c55e',
            display: 'inline-block',
            animation: 'pulse-soft 2s infinite'
          }} />
          COGNITIVE ENGINE ONLINE
        </div>
      </div>

      {/* ── Top Summary Grid ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px',
        marginBottom: '28px'
      }}>
        {[
          { label: 'Total Knowledge blocks', value: totalContent, icon: FileText, color: '#a78bfa', desc: 'Notes and documents' },
          { label: 'Semantic Discoveries', value: stats.totalSearches, icon: Search, color: '#c4b5fd', desc: 'Vector search operations' },
          { label: 'AI Synthesis Threads', value: stats.totalAiQueries, icon: MessageSquare, color: '#8b5cf6', desc: 'RAG dialog requests' },
          { label: 'Active Concepts Map', value: stats.totalTags, icon: Tag, color: '#6d28d9', desc: 'Categorized taxonomies' },
        ].map((item, idx) => (
          <div
            key={idx}
            className="glass-card"
            style={{
              padding: '20px',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(124, 58, 237, 0.08)',
                border: '1px solid rgba(124, 58, 237, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <item.icon size={15} color={item.color} />
              </div>
              <span style={{ fontSize: '11px', color: '#52525b', fontWeight: 500 }}>STAT.{idx + 1}</span>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: '#f4f4f5', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              {item.value}
            </div>
            <div style={{ fontSize: '12.5px', color: '#a1a1aa', fontWeight: 600, marginTop: '4px' }}>
              {item.label}
            </div>
            <div style={{ fontSize: '11px', color: '#52525b', marginTop: '2px' }}>
              {item.desc}
            </div>
          </div>
        ))}
      </div>

      {/* ── Visual Graph: Weekly Growth Curve ── */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={15} color="#8b5cf6" /> Cognitive Ingestion Trend
            </h3>
            <p style={{ fontSize: '11.5px', color: '#71717a' }}>Volume of knowledge ingested & processed over the past 7 active periods</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: '#71717a' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#8b5cf6', display: 'inline-block' }} /> Ingested
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: 'rgba(124, 58, 237, 0.2)', display: 'inline-block' }} /> Forecast
            </span>
          </div>
        </div>

        {/* Beautiful custom SVG Area Chart */}
        <div style={{ width: '100%', height: '160px', position: 'relative' }}>
          <svg viewBox="0 0 1000 150" preserveAspectRatio="none" style={{ width: '100%', height: '150px', display: 'block' }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.00" />
              </linearGradient>
            </defs>
            {/* Grid Lines */}
            <line x1="0" y1="130" x2="1000" y2="130" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="80" x2="1000" y2="80" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1="30" x2="1000" y2="30" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

            {/* Ingested Path area & stroke */}
            <path
              d="M 0 130 Q 150 110 300 60 T 600 80 T 900 35 L 1000 30 L 1000 150 L 0 150 Z"
              fill="url(#areaGrad)"
            />
            <path
              d="M 0 130 Q 150 110 300 60 T 600 80 T 900 35 L 1000 30"
              fill="none"
              stroke="#8b5cf6"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Glowing dots */}
            <circle cx="300" cy="60" r="4.5" fill="#a78bfa" stroke="#09090b" strokeWidth="1.5" />
            <circle cx="600" cy="80" r="4.5" fill="#a78bfa" stroke="#09090b" strokeWidth="1.5" />
            <circle cx="900" cy="35" r="4.5" fill="#a78bfa" stroke="#09090b" strokeWidth="1.5" />
          </svg>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '10.5px',
            color: '#52525b',
            marginTop: '8px',
            padding: '0 4px'
          }}>
            <span>6 days ago</span>
            <span>4 days ago</span>
            <span>2 days ago</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* ── Three Column Grid Section ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '20px',
        marginBottom: '28px',
        alignItems: 'stretch'
      }}>
        
        {/* Column 1: Live Activity Feed */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={15} color="#8b5cf6" /> Live Cognitive Log
            </h3>
            <p style={{ fontSize: '11.5px', color: '#71717a' }}>Chronological timeline of raw sync events</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
            {recentActivity.length > 0 ? (
              recentActivity.slice(0, 5).map((log, idx) => (
                <div key={log.id || idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    background: log.action === 'CREATE' ? 'rgba(34, 197, 94, 0.08)' : 'rgba(139, 92, 246, 0.08)',
                    border: log.action === 'CREATE' ? '1px solid rgba(34, 197, 94, 0.15)' : '1px solid rgba(139, 92, 246, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontSize: '10px',
                    fontWeight: 800,
                    color: log.action === 'CREATE' ? '#4ade80' : '#c4b5fd'
                  }}>
                    {log.action[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                      <span style={{ fontSize: '12.5px', color: '#cbd5e1', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.action} {log.entity}
                      </span>
                      <span style={{ fontSize: '10px', color: '#52525b', flexShrink: 0 }}>{getRelativeTime(log.createdAt)}</span>
                    </div>
                    {log.metadata && (
                      <p style={{ fontSize: '11px', color: '#71717a', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {JSON.parse(log.metadata).title || log.metadata}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '24px', textAlign: 'center' }}>
                <Clock size={20} color="#3f3f46" style={{ marginBottom: '8px' }} />
                <p style={{ fontSize: '12px', color: '#52525b' }}>No activity logged yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Content Breakdown & Indexes */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={15} color="#8b5cf6" /> Content Balance & RAG
            </h3>
            <p style={{ fontSize: '11.5px', color: '#71717a' }}>Types distribution and retrieval mapping health</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
            {stats.notesByType.length > 0 ? (
              stats.notesByType.map((item) => {
                const pct = totalContent > 0 ? (item.count / totalContent) * 100 : 0;
                return (
                  <div key={item.type}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px' }}>
                      <span style={{ color: '#a1a1aa', textTransform: 'capitalize', fontWeight: 500 }}>
                        {item.type.toLowerCase().replace(/_/g, ' ')}
                      </span>
                      <span style={{ color: '#71717a', fontWeight: 600 }}>{item.count}</span>
                    </div>
                    <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '99px', overflow: 'hidden' }}>
                      <div
                        style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg, #c4b5fd, #8b5cf6)', borderRadius: '99px', transition: 'width 1s ease' }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '24px', textAlign: 'center' }}>
                <FileText size={20} color="#3f3f46" style={{ marginBottom: '8px' }} />
                <p style={{ fontSize: '12px', color: '#52525b' }}>No note records to map balance.</p>
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Topics Velocity Map */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={15} color="#8b5cf6" /> Concept Concentration
            </h3>
            <p style={{ fontSize: '11.5px', color: '#71717a' }}>Top tags by reference count density</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
            {stats.topTags.length > 0 ? (
              stats.topTags.map((tag, idx) => {
                const maxCount = stats.topTags[0]?.count || 1;
                const pct = (tag.count / maxCount) * 100;
                return (
                  <div key={tag.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px' }}>
                      <span style={{ color: '#cbd5e1', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#52525b', fontSize: '11px', width: '14px', fontWeight: 700 }}>#{idx + 1}</span>
                        {tag.name}
                      </span>
                      <span style={{ color: '#71717a' }}>{tag.count} references</span>
                    </div>
                    <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '99px', overflow: 'hidden' }}>
                      <div
                        style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg, #8b5cf6, #7c3aed)', borderRadius: '99px', transition: 'width 1s ease' }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '24px', textAlign: 'center' }}>
                <Tag size={20} color="#3f3f46" style={{ marginBottom: '8px' }} />
                <p style={{ fontSize: '12px', color: '#52525b' }}>No topic tags to generate density map.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── Bottom Section: Profile Archetype & Recommendations ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
        alignItems: 'stretch'
      }}>
        
        {/* Archetype Card */}
        <div className="glass-card" style={{
          padding: '24px',
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05) 0%, rgba(9, 9, 11, 0.95) 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'rgba(139, 92, 246, 0.1)',
            border: '1px solid rgba(139, 92, 246, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px'
          }}>
            <Brain size={18} color="#a78bfa" />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
            Cognitive Profile
          </span>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#fafafa', letterSpacing: '-0.02em', marginBottom: '8px' }}>
            {archetype.title}
          </h2>
          <p style={{ fontSize: '13px', color: '#a1a1aa', lineHeight: 1.6 }}>
            {archetype.desc}
          </p>
        </div>

        {/* AI Recommendations */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f4f4f5', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lightbulb size={16} color="#fbbf24" /> RAG System Optimizations
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '11px', padding: '1px 6px', background: 'rgba(251, 191, 36, 0.08)', border: '1px solid rgba(251, 191, 36, 0.15)', borderRadius: '4px', color: '#fbbf24', fontWeight: 700 }}>
                TIP 1
              </div>
              <div style={{ fontSize: '12.5px', color: '#cbd5e1', lineHeight: '1.4' }}>
                Write concise summaries of longer notes. Shorter paragraphs improve vector database indexing efficiency.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '11px', padding: '1px 6px', background: 'rgba(251, 191, 36, 0.08)', border: '1px solid rgba(251, 191, 36, 0.15)', borderRadius: '4px', color: '#fbbf24', fontWeight: 700 }}>
                TIP 2
              </div>
              <div style={{ fontSize: '12.5px', color: '#cbd5e1', lineHeight: '1.4' }}>
                Use commas to separate multiple tag names during note creation. This helps build dense concept graphs.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '11px', padding: '1px 6px', background: 'rgba(251, 191, 36, 0.08)', border: '1px solid rgba(251, 191, 36, 0.15)', borderRadius: '4px', color: '#fbbf24', fontWeight: 700 }}>
                TIP 3
              </div>
              <div style={{ fontSize: '12.5px', color: '#cbd5e1', lineHeight: '1.4' }}>
                Ask AI Chat to &quot;find connections between my ideas&quot; to discover linked pathways across distinct workspaces.
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
