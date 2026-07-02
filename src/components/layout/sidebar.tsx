'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  Brain, LayoutDashboard, FileText, Search, MessageSquare,
  Network, FolderOpen, Sparkles, Settings, LogOut, Plus,
  Upload, BarChart3, Command, X,
} from 'lucide-react';
import { useAuthStore, useUIStore } from '@/lib/stores';
import { authApi } from '@/lib/api';
import Link from 'next/link';

const navItems = [
  { href: '/dashboard',          label: 'Dashboard',       icon: LayoutDashboard },
  { href: '/dashboard/notes',    label: 'Notes',           icon: FileText },
  { href: '/dashboard/search',   label: 'Search',          icon: Search },
  { href: '/dashboard/chat',     label: 'AI Chat',         icon: MessageSquare },
  { href: '/dashboard/graph',    label: 'Knowledge Graph', icon: Network },
  { href: '/dashboard/projects', label: 'Projects',        icon: FolderOpen },
  { href: '/dashboard/generate', label: 'AI Generate',     icon: Sparkles },
  { href: '/dashboard/upload',   label: 'Upload',          icon: Upload },
  { href: '/dashboard/insights', label: 'Insights',        icon: BarChart3 },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuthStore();
  const { setCommandPaletteOpen } = useUIStore();

  const handleLogout = async () => {
    try {
      await authApi.logout();
      useAuthStore.getState().logout();
      router.push('/login');
    } catch {
      router.push('/login');
    }
  };

  const handleNavClick = () => { onClose?.(); };

  return (
    <>
      {/* Sidebar */}
      <div
        className="app-sidebar"
        style={{
          width: '252px',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          background: '#0c0c0f',
          borderRight: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          overflow: 'hidden',
        }}
      >
        {/* Logo row */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '14px 14px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          flexShrink: 0,
        }}>
          <div style={{
            width: '30px', height: '30px', borderRadius: '9px',
            background: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 2px 10px rgba(124,58,237,0.30)',
          }}>
            <Brain size={15} color="white" />
          </div>
          <span style={{
            fontSize: '15px', fontWeight: 700,
            letterSpacing: '-0.03em', flex: 1,
            color: '#f4f4f5',
          }}>NEXUS</span>
          {/* Mobile close */}
          <button
            onClick={onClose}
            className="sidebar-close-btn"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#52525b', padding: '4px', borderRadius: '6px',
              display: 'flex', alignItems: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* New Note + Command */}
        <div style={{ padding: '10px 10px 4px', flexShrink: 0 }}>
          <Link
            href="/dashboard/notes/new"
            onClick={handleNavClick}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              padding: '8px 10px', borderRadius: '9px', textDecoration: 'none',
              background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
              color: 'white', fontSize: '13px', fontWeight: 500,
              boxShadow: '0 2px 10px rgba(124,58,237,0.25)',
              transition: 'opacity 0.2s, transform 0.2s',
              letterSpacing: '-0.01em',
            }}
            onMouseEnter={e => { e.currentTarget.style.opacity = '0.88'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            <Plus size={14} /> New Note
          </Link>

          <button
            onClick={() => { setCommandPaletteOpen(true); handleNavClick(); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between',
              width: '100%', padding: '7px 10px', marginTop: '4px',
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: '#52525b', fontSize: '12px', borderRadius: '8px',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.color = '#71717a'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#52525b'; }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Command size={12} /> Command palette
            </span>
            <kbd style={{
              fontSize: '10px', background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.07)', padding: '2px 6px',
              borderRadius: '5px', fontFamily: 'monospace', color: '#52525b',
            }}>⌘K</kbd>
          </button>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
          <p style={{
            fontSize: '10px', fontWeight: 700, color: '#3f3f46',
            textTransform: 'uppercase', letterSpacing: '0.10em',
            padding: '10px 8px 4px',
          }}>Navigation</p>

          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={handleNavClick}
                style={{
                  display: 'flex', alignItems: 'center', gap: '9px',
                  padding: '7px 10px', borderRadius: '8px',
                  textDecoration: 'none', marginBottom: '1px',
                  fontSize: '13.5px', fontWeight: isActive ? 500 : 400,
                  color: isActive ? '#a78bfa' : '#71717a',
                  background: isActive ? 'rgba(124,58,237,0.10)' : 'transparent',
                  borderLeft: isActive ? '2px solid #7c3aed' : '2px solid transparent',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                    e.currentTarget.style.color = '#a1a1aa';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#71717a';
                  }
                }}
              >
                <Icon size={15} style={{ flexShrink: 0 }} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '8px 10px',
          flexShrink: 0,
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '9px',
            padding: '7px 8px', borderRadius: '9px',
          }}>
            {/* Avatar */}
            <div style={{
              width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
              background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, color: 'white',
            }}>
              {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '12.5px', fontWeight: 600, color: '#d4d4d8',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {user?.name || 'User'}
              </div>
              <div style={{
                fontSize: '11px', color: '#52525b',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {user?.email || ''}
              </div>
            </div>
            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '2px', flexShrink: 0 }}>
              <Link
                href="/dashboard/settings"
                title="Settings"
                onClick={handleNavClick}
                style={{
                  width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '7px', color: '#52525b', textDecoration: 'none',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#a1a1aa'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#52525b'; }}
              >
                <Settings size={13} />
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                style={{
                  width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '7px', color: '#52525b', background: 'none', border: 'none', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.10)'; e.currentTarget.style.color = '#ef4444'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#52525b'; }}
              >
                <LogOut size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive CSS */}
      <style>{`
        @media (min-width: 1024px) {
          .app-sidebar { transform: translateX(0) !important; }
          .sidebar-close-btn { display: none !important; }
        }
        @media (max-width: 1023px) {
          .app-sidebar {
            transform: ${mobileOpen ? 'translateX(0)' : 'translateX(-100%)'};
            box-shadow: ${mobileOpen ? '4px 0 40px rgba(0,0,0,0.7)' : 'none'};
          }
        }
      `}</style>
    </>
  );
}
