'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Brain, Search, Network, Sparkles, FileText, ArrowRight, Zap, Shield, Layers } from 'lucide-react';

const features = [
  { icon: Brain, title: 'AI Second Brain', description: 'Ask questions about your saved knowledge. Get instant answers with source citations using RAG.', color: '#8b5cf6' },
  { icon: Network, title: 'Knowledge Graph', description: 'Automatically discover connections between your notes, concepts, and research topics.', color: '#a78bfa' },
  { icon: Search, title: 'Semantic Search', description: 'Find anything instantly with AI-powered hybrid search. Search by meaning, not just keywords.', color: '#7c3aed' },
  { icon: FileText, title: 'Universal Capture', description: 'Save notes, PDFs, articles, URLs, and meeting notes. Everything organized in one place.', color: '#6d28d9' },
  { icon: Sparkles, title: 'AI Research Assistant', description: 'Generate summaries, reports, and insights directly from your knowledge base.', color: '#f59e0b' },
  { icon: Layers, title: 'Smart Workspaces', description: 'Organize into projects and research spaces, each with its own AI context and memory.', color: '#8b5cf6' },
];

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => { if (data.user) router.push('/dashboard'); })
      .catch(() => {});
  }, [router]);

  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090b',
      color: '#fafafa',
      fontFamily: 'inherit',
      overflowX: 'hidden',
    }}>
      {/* Background blobs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '-10%', left: '20%', width: '600px', height: '600px', background: 'rgba(37,99,235,0.04)', borderRadius: '50%', filter: 'blur(120px)' }} />
        <div style={{ position: 'absolute', bottom: '-10%', right: '20%', width: '500px', height: '500px', background: 'rgba(15,118,110,0.03)', borderRadius: '50%', filter: 'blur(100px)' }} />
      </div>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'relative', zIndex: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '18px 32px', maxWidth: '1100px', margin: '0 auto',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(37,99,235,0.22)',
          }}>
            <Brain size={18} color="white" />
          </div>
          <span style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '-0.02em' }}>NEXUS</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => router.push('/login')}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: '#a1a1aa', fontSize: '14px', fontWeight: 500, padding: '8px 14px',
              borderRadius: '8px', transition: 'color 0.15s',
            }}
          >
            Sign In
          </button>
          <button
            onClick={() => router.push('/register')}
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
              border: 'none', cursor: 'pointer', color: 'white',
              fontSize: '14px', fontWeight: 500, padding: '9px 18px',
              borderRadius: '9px', display: 'flex', alignItems: 'center', gap: '6px',
              boxShadow: '0 2px 10px rgba(37,99,235,0.25)',
            }}
          >
            Get Started <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <main style={{ position: 'relative', zIndex: 10, maxWidth: '1100px', margin: '0 auto', padding: '0 32px' }}>
        <div style={{ textAlign: 'center', padding: '60px 16px 56px', animation: 'fadeIn 0.5s ease-out' }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '6px 16px', borderRadius: '99px',
            border: '1px solid rgba(37,99,235,0.2)', background: 'rgba(37,99,235,0.07)',
            color: '#60a5fa', fontSize: '13px', fontWeight: 500, marginBottom: '28px',
          }}>
            <Sparkles size={13} /> AI-Powered Knowledge Engine
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: 'clamp(40px, 7vw, 72px)', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: '1.05', marginBottom: '20px' }}>
            <span style={{ background: 'linear-gradient(180deg, #ffffff 0%, #a1a1aa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Your AI-Powered
            </span>
            <br />
            <span style={{ background: 'linear-gradient(135deg, #60a5fa, #3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Second Brain
            </span>
          </h1>

          <p style={{ fontSize: '17px', color: '#71717a', lineHeight: '1.7', maxWidth: '520px', margin: '0 auto 36px' }}>
            Capture everything you learn. Let AI find connections you never knew existed. Transform information into actionable intelligence.
          </p>

          {/* CTAs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '52px' }}>
            <button
              onClick={() => router.push('/register')}
              style={{
                background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                border: 'none', cursor: 'pointer', color: 'white',
                fontSize: '15px', fontWeight: 500, padding: '14px 28px',
                borderRadius: '11px', display: 'flex', alignItems: 'center', gap: '8px',
                boxShadow: '0 4px 20px rgba(37,99,235,0.3)',
              }}
            >
              Start Building Free <ArrowRight size={16} />
            </button>
            <button
              onClick={() => router.push('/login')}
              style={{
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                cursor: 'pointer', color: '#e2e8f0',
                fontSize: '15px', fontWeight: 500, padding: '14px 28px',
                borderRadius: '11px',
              }}
            >
              Sign In
            </button>
          </div>

          {/* Features pill row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '24px' }}>
            {[
              { label: 'Semantic Search', icon: Search },
              { label: 'Knowledge Graph', icon: Network },
              { label: 'RAG Engine', icon: Zap },
              { label: 'AI Assistant', icon: Sparkles },
            ].map(({ label, icon: Icon }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13px', color: '#52525b' }}>
                <Icon size={15} color="#7c3aed" /> {label}
              </div>
            ))}
          </div>
        </div>

        {/* ── Features Grid ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '16px',
          paddingBottom: '80px',
          animation: 'fadeIn 0.6s ease-out 0.2s both',
        }}>
          {features.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              style={{
                background: 'rgba(24,24,27,0.7)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '16px',
                padding: '24px',
                transition: 'all 0.2s ease',
                backdropFilter: 'blur(10px)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(37,99,235,0.2)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <div style={{
                width: '40px', height: '40px', borderRadius: '11px',
                background: `${color}12`, border: `1px solid ${color}25`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '16px',
              }}>
                <Icon size={20} color={color} />
              </div>
              <h3 style={{ fontSize: '15px', fontWeight: 650, color: '#fafafa', marginBottom: '8px' }}>{title}</h3>
              <p style={{ fontSize: '13.5px', color: '#71717a', lineHeight: '1.6' }}>{description}</p>
            </div>
          ))}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer style={{
        position: 'relative', zIndex: 10,
        borderTop: '1px solid rgba(255,255,255,0.05)',
        padding: '24px 32px',
      }}>
        <div style={{
          maxWidth: '1100px', margin: '0 auto',
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#52525b', fontSize: '13px' }}>
            <Brain size={15} /> NEXUS — Your AI Second Brain
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: '#52525b' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Shield size={13} /> Private & Secure</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
