'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { CommandPaletteWrapper } from '@/components/layout/command-palette';
import { useAuthStore } from '@/lib/stores';
import { Loader2, Menu, Brain } from 'lucide-react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, isLoading, setUser } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        if (data.user) {
          setUser(data.user);
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      }
    };
    checkAuth();
  }, [router, setUser]);

  if (isLoading || !user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--color-bg-primary)',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{
          width: '48px', height: '48px', borderRadius: '14px',
          background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(124,58,237,0.20)',
        }}>
          <Brain size={24} color="white" />
        </div>
        <Loader2 size={18} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
        <p style={{ fontSize: '13px', color: '#475569' }}>Loading your brain...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg-primary)' }}>
      {/* ── Mobile backdrop overlay ── */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 45,
            display: 'none', // overridden by media query below
          }}
          className="mobile-backdrop"
        />
      )}

      {/* ── Sidebar ── */}
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* ── Main content area ── */}
      <div className="main-area" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, overflow: 'hidden', height: '100vh' }}>
        {/* Mobile top header */}
        <header className="mobile-header" style={{
          height: '52px', display: 'flex', alignItems: 'center',
          padding: '0 16px', gap: '12px', flexShrink: 0,
          background: 'var(--color-bg-secondary)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          backdropFilter: 'blur(12px)',
        }}>
          <button
            onClick={() => setSidebarOpen(true)}
            style={{
              width: '34px', height: '34px', borderRadius: '8px',
              background: 'transparent', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#94a3b8',
            }}
          >
            <Menu size={18} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '26px', height: '26px', borderRadius: '7px',
              background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Brain size={14} color="white" />
            </div>
            <span style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.02em' }}>NEXUS</span>
          </div>
        </header>

        {/* Page content */}
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {children}
        </div>
      </div>

      <CommandPaletteWrapper />

      {/* Responsive styles via a style tag */}
      <style>{`
        /* Desktop: sidebar always visible, header hidden */
        @media (min-width: 1024px) {
          .mobile-header { display: none !important; }
          .mobile-backdrop { display: none !important; }
          .main-area { margin-left: 260px; }
        }
        /* Mobile/Tablet: sidebar hidden, header shown */
        @media (max-width: 1023px) {
          .mobile-header { display: flex !important; }
          .main-area { margin-left: 0 !important; }
          .mobile-backdrop { display: block !important; }
        }
      `}</style>
    </div>
  );
}
