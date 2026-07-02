'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FolderOpen, Plus, FileText, File, CheckSquare, Loader2, ArrowRight
} from 'lucide-react';
import { projectsApi } from '@/lib/api';

interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  type: string;
  createdAt: string;
  updatedAt: string;
  _count: { notes: number; documents: number; tasks: number };
}

const projectTypeColors: Record<string, string> = {
  GENERAL: 'linear-gradient(135deg, #64748b, #475569)',
  RESEARCH: 'linear-gradient(135deg, #7c3aed, #5b21b6)',
  STUDY: 'linear-gradient(135deg, #10b981, #059669)',
  STARTUP: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
  JOURNAL: 'linear-gradient(135deg, #f59e0b, #d97706)',
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('GENERAL');
  const [creating, setCreating] = useState(false);

  const loadProjects = async () => {
    try {
      const data = await projectsApi.list();
      setProjects(data.projects as unknown as Project[]);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await projectsApi.create({ name, description, type });
      await loadProjects();
      setShowCreate(false);
      setName('');
      setDescription('');
      setType('GENERAL');
    } catch (error) {
      console.error('Failed to create project:', error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '4px' }}>Projects Workspaces</h1>
          <p style={{ fontSize: '13.5px', color: '#64748b' }}>
            Organize note records and reference sources into isolated contexts
          </p>
        </div>
        
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', fontSize: '13px', cursor: 'pointer' }}
        >
          <Plus size={14} /> New Workspace
        </button>
      </div>

      {/* Workspace Creation Overlay Modal */}
      {showCreate && (
        <div
          onClick={() => setShowCreate(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(5px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '460px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
              animation: 'scaleIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <h2 style={{ fontSize: '16.5px', fontWeight: 750, color: '#f0f6ff', marginBottom: '16px' }}>
              Create Project Workspace
            </h2>
            
            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', marginBottom: '5px' }}>
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. AI Research Group"
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    color: '#f0f6ff',
                    outline: 'none',
                  }}
                  autoFocus
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', marginBottom: '5px' }}>
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain what is researched in this workspace context..."
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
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

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', marginBottom: '5px' }}>
                  Project Type Classification
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    color: '#cbd5e1',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="GENERAL">General</option>
                  <option value="RESEARCH">Research Study</option>
                  <option value="STUDY">Academic study</option>
                  <option value="STARTUP">Startup business idea</option>
                  <option value="JOURNAL">Personal log / Journal</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="btn-secondary"
                  style={{ padding: '8px 14px', fontSize: '12.5px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary"
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 16px', fontSize: '12.5px', cursor: 'pointer',
                    opacity: creating ? 0.7 : 1,
                  }}
                >
                  {creating ? (
                    <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  ) : (
                    <Plus size={13} />
                  )}
                  Create Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grid listing */}
      {loading ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '16px',
        }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '160px', borderRadius: '14px' }} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div style={{
          background: 'var(--color-bg-tertiary)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '16px',
          padding: '60px 24px',
          textAlign: 'center',
          maxWidth: '480px',
          margin: '40px auto 0',
        }}>
          <FolderOpen size={40} color="#334155" style={{ margin: '0 auto 14px' }} />
          <h2 style={{ fontSize: '16.5px', fontWeight: 750, marginBottom: '6px' }}>No active workspaces</h2>
          <p style={{ fontSize: '13.5px', color: '#475569', marginBottom: '20px', lineHeight: 1.5 }}>
            You haven&apos;t added any workspaces yet. Create one to organize notes and document sets.
          </p>
          <button onClick={() => setShowCreate(true)} className="btn-primary" style={{ padding: '9px 18px', fontSize: '13px' }}>
            <Plus size={13} /> Create Workspace
          </button>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '16px',
        }}>
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/dashboard/notes?projectId=${project.id}`}
              style={{
                background: 'var(--color-bg-tertiary)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '14px',
                padding: '20px',
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: '170px',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
                transition: 'all 0.2s ease',
              }}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    background: projectTypeColors[project.type] || projectTypeColors.GENERAL,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                  }}>
                    {project.icon || '📁'}
                  </div>
                  <ArrowRight size={13} color="#475569" />
                </div>

                <h3 style={{ fontSize: '14.5px', fontWeight: 650, color: '#f0f6ff', margin: '0 0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {project.name}
                </h3>
                {project.description && (
                  <p style={{ fontSize: '13px', color: '#64748b', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {project.description}
                  </p>
                )}
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '11px',
                color: '#475569',
                borderTop: '1px solid rgba(255,255,255,0.03)',
                paddingTop: '10px',
                marginTop: '10px',
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><FileText size={10} /> {project._count.notes} notes</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><File size={10} /> {project._count.documents} docs</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><CheckSquare size={10} /> {project._count.tasks} tasks</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
