'use client';

import { useEffect, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUIStore } from '@/lib/stores';
import {
  FileText,
  Search,
  MessageSquare,
  Network,
  FolderOpen,
  Sparkles,
  Upload,
  LayoutDashboard,
  Settings,
  Plus,
} from 'lucide-react';

const commands = [
  { id: 'new-note', label: 'New Note', icon: Plus, href: '/dashboard/notes/new' },
  { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, href: '/dashboard' },
  { id: 'notes', label: 'Go to Notes', icon: FileText, href: '/dashboard/notes' },
  { id: 'search', label: 'Search Knowledge', icon: Search, href: '/dashboard/search' },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare, href: '/dashboard/chat' },
  { id: 'graph', label: 'Knowledge Graph', icon: Network, href: '/dashboard/graph' },
  { id: 'projects', label: 'Projects', icon: FolderOpen, href: '/dashboard/projects' },
  { id: 'generate', label: 'AI Generate', icon: Sparkles, href: '/dashboard/generate' },
  { id: 'upload', label: 'Upload Files', icon: Upload, href: '/dashboard/upload' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/settings' },
];

export function CommandPaletteWrapper() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useUIStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  return <CommandPaletteDialog />;
}

function CommandPaletteDialog() {
  const router = useRouter();
  const { setCommandPaletteOpen } = useUIStore();
  const [search, setSearch] = useState('');

  const handleSelect = useCallback(
    (href: string) => {
      setCommandPaletteOpen(false);
      router.push(href);
    },
    [router, setCommandPaletteOpen]
  );

  const filteredCommands = commands.filter((cmd) =>
    cmd.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      className="command-overlay"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="command-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          className="command-input"
          placeholder="Type a command or search..."
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="max-h-[320px] overflow-y-auto py-2 px-2">
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider px-3 py-1.5">
            Quick Actions
          </div>
          {filteredCommands.map((cmd) => (
            <button
              key={cmd.id}
              onClick={() => handleSelect(cmd.href)}
              className="command-item w-full text-left rounded-md"
            >
              <cmd.icon className="w-4 h-4 text-zinc-400" />
              <span>{cmd.label}</span>
            </button>
          ))}
          {filteredCommands.length === 0 && (
            <div className="px-3 py-4 text-sm text-zinc-500 text-center">
              No commands found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
