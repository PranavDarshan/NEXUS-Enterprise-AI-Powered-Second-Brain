'use client';

import { useState } from 'react';
import { Sparkles, Loader2, Copy, Check, FileText, BookOpen, Lightbulb, Presentation, Code, Brain } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiApi } from '@/lib/api';

const contentTypes = [
  { value: 'blog post', label: 'Blog Post', icon: FileText, desc: 'Structured article output' },
  { value: 'research report', label: 'Research Report', icon: BookOpen, desc: 'Detailed reference doc' },
  { value: 'summary', label: 'Summary Briefing', icon: Brain, desc: 'Key summaries overview' },
  { value: 'study guide', label: 'Study Guide', icon: Lightbulb, desc: 'Topics indexing map' },
  { value: 'startup concept', label: 'Startup Concept', icon: Code, desc: 'Business conceptual layout' },
  { value: 'presentation outline', label: 'Presentation outline', icon: Presentation, desc: 'Key slide deck bullet outline' },
];

export default function GeneratePage() {
  const [type, setType] = useState('blog post');
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sources, setSources] = useState<Array<{ id: string; title: string }>>([]);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setResult('');
    try {
      const data = await aiApi.generate({ type, topic, context: context || undefined });
      setResult(data.content);
      setSources(data.sources as Array<{ id: string; title: string }>);
    } catch (error) {
      setResult('Generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Page Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        marginBottom: '32px',
        paddingTop: '16px'
      }}>
        <div style={{
          width: '52px', height: '52px', borderRadius: '14px',
          background: 'linear-gradient(135deg, #fbbf24, #d97706)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '14px',
          boxShadow: '0 8px 20px rgba(251,191,36,0.2)'
        }}>
          <Sparkles size={22} color="white" />
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#f0f6ff', letterSpacing: '-0.02em', margin: '0 0 4px' }}>
          AI Content Generator
        </h1>
        <p style={{ fontSize: '13.5px', color: '#64748b', maxWidth: '420px', margin: 0 }}>
          Generate custom research documents, briefs, and studies using your knowledge base as context.
        </p>
      </div>

      {/* Main Form + Output Layout */}
      <div style={{
        display: 'flex',
        gap: '24px',
        alignItems: 'flex-start',
        flexWrap: 'wrap'
      }}>
        {/* Left pane: Inputs */}
        <div style={{ flex: '1 1 450px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{
            background: 'var(--color-bg-tertiary)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
          }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '16px' }}>
              Generation Configuration
            </h3>

            {/* Type selector */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '8px' }}>
                Content Output Format
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {contentTypes.map((ct) => {
                  const isSelected = type === ct.value;
                  return (
                    <button
                      key={ct.value}
                      onClick={() => setType(ct.value)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: isSelected ? '1px solid rgba(124,58,237,0.35)' : '1px solid rgba(255,255,255,0.06)',
                        background: isSelected ? 'rgba(124,58,237,0.08)' : 'transparent',
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: isSelected ? '#a78bfa' : '#94a3b8',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      <ct.icon size={13} style={{ marginBottom: '4px', display: 'block' }} />
                      <div style={{ fontSize: '12px', fontWeight: 650, color: isSelected ? '#f0f6ff' : '#cbd5e1' }}>{ct.label}</div>
                      <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px', lineHeight: 1.2 }}>{ct.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Topic Input */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Core Subject / Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Next-generation hybrid RAG database architectures"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '13.5px',
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  color: '#f0f6ff',
                  outline: 'none',
                }}
              />
            </div>

            {/* Context Textarea */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Additional Prompt Context (optional)
              </label>
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Add specific instructions, angles, source names, or key points to prioritize..."
                style={{
                  width: '100%',
                  minHeight: '90px',
                  padding: '10px 12px',
                  fontSize: '13.5px',
                  background: 'var(--color-bg-elevated)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  color: '#f0f6ff',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {/* Submit button */}
            <button
              onClick={handleGenerate}
              disabled={loading || !topic.trim()}
              className="btn-primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '12px',
                fontSize: '13.5px',
                fontWeight: 650,
                cursor: 'pointer',
                opacity: (loading || !topic.trim()) ? 0.5 : 1,
              }}
            >
              {loading ? (
                <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Generating content...</>
              ) : (
                <><Sparkles size={14} /> Generate Outline / Draft</>
              )}
            </button>
          </div>
        </div>

        {/* Right pane: Output Preview */}
        <div style={{ flex: '1.2 1 500px', minWidth: 0 }}>
          {loading ? (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '48px 24px',
              height: '420px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
            }}>
              <Loader2 size={24} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite', marginBottom: '14px' }} />
              <h4 style={{ fontSize: '14px', fontWeight: 650, color: '#f0f6ff', marginBottom: '4px' }}>Drafting document content</h4>
              <p style={{ fontSize: '12.5px', color: '#64748b', margin: 0, maxWidth: '280px', lineHeight: 1.5 }}>
                Nexus is indexing your database documents to compile reference sections...
              </p>
            </div>
          ) : result ? (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '12px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#cbd5e1' }}>Draft Preview</span>
                <button
                  onClick={handleCopy}
                  className="btn-secondary"
                  style={{
                    display: 'flex', alignItems: 'center', gap: '5px',
                    padding: '6px 12px', fontSize: '11.5px', cursor: 'pointer',
                  }}
                >
                  {copied ? (
                    <><Check size={12} color="#34d399" /> Copied</>
                  ) : (
                    <><Copy size={12} /> Copy to Clipboard</>
                  )}
                </button>
              </div>

              {/* Rendered output */}
              <div className="markdown-content" style={{ fontSize: '13.5px', lineHeight: 1.7, color: '#cbd5e1', maxHeight: '420px', overflowY: 'auto', paddingRight: '8px' }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
              </div>

              {/* Citations used */}
              {sources.length > 0 && (
                <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <p style={{ fontSize: '10px', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                    Reference Citations Indexed
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {sources.map((s) => (
                      <span
                        key={s.id}
                        style={{
                          fontSize: '11px',
                          color: '#cbd5e1',
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          padding: '4px 10px',
                          borderRadius: '6px',
                        }}
                      >
                        {s.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: '16px',
              padding: '56px 24px',
              height: '420px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
            }}>
              <Sparkles size={28} color="#334155" style={{ marginBottom: '14px' }} />
              <p style={{ fontSize: '13.5px', color: '#475569', margin: 0, maxWidth: '240px', lineHeight: 1.5 }}>
                Your generated outline or article brief will be previewed here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
