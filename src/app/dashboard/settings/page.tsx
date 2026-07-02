'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Bell, Database, Brain, LogOut, Save, Loader2, Key
} from 'lucide-react';
import { useAuthStore } from '@/lib/stores';
import { authApi } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [name, setName] = useState('');
  const [groqKey, setGroqKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [preferredModel, setPreferredModel] = useState('llama-3.3-70b-versatile');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const tabs = [
    { id: 'profile', label: 'Profile Settings', icon: User },
    { id: 'ai', label: 'AI Configuration', icon: Brain },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'data', label: 'Data & Storage', icon: Database },
  ];

  useEffect(() => {
    if (user) {
      setName(user.name || '');
    }
    if (typeof window !== 'undefined') {
      setGroqKey(localStorage.getItem('nexus_groq_api_key') || '');
      setOpenaiKey(localStorage.getItem('nexus_openai_api_key') || '');
      setPreferredModel(localStorage.getItem('nexus_preferred_model') || 'llama-3.3-70b-versatile');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Simulate profile update or integrate if api supports
      await new Promise((resolve) => setTimeout(resolve, 500));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save profile:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('nexus_groq_api_key', groqKey);
        localStorage.setItem('nexus_openai_api_key', openaiKey);
        localStorage.setItem('nexus_preferred_model', preferredModel);
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save keys:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await authApi.logout();
    useAuthStore.getState().logout();
    router.push('/login');
  };

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
      <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '24px' }}>Settings</h1>

      <div style={{ display: 'flex', gap: '28px', flexWrap: 'wrap' }}>
        
        {/* Sidebar Nav */}
        <div style={{ width: '200px', display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: isActive ? '#a78bfa' : '#71717a',
                  background: isActive ? 'rgba(124,58,237,0.08)' : 'transparent',
                  border: '1px solid',
                  borderColor: isActive ? 'rgba(124,58,237,0.18)' : 'transparent',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#fafafa';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#71717a';
                }}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            );
          })}
          
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '10px 14px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#ef4444',
              background: 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'left',
              marginTop: '20px',
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>

        {/* Content Pane */}
        <div style={{ flex: 1, minWidth: '280px' }}>
          
          {/* Success Banner */}
          {saveSuccess && (
            <div style={{
              background: 'rgba(34,197,94,0.08)',
              border: '1px solid rgba(34,197,94,0.18)',
              color: '#4ade80',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '16px',
              animation: 'fadeIn 0.2s ease-out',
            }}>
              ✓ Configuration updated successfully.
            </div>
          )}

          {/* Profile Details Tab */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <User size={16} color="#7c3aed" /> Personal Profile
              </h2>
              
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#a1a1aa', marginBottom: '5px' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '8px',
                    color: '#fafafa',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#a1a1aa', marginBottom: '5px' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.04)',
                    borderRadius: '8px',
                    color: '#71717a',
                    outline: 'none',
                    cursor: 'not-allowed',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
                style={{
                  alignSelf: 'flex-start',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  fontSize: '13px',
                }}
              >
                {saving ? (
                  <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Save size={13} />
                )}
                Save Profile
              </button>
            </form>
          )}

          {/* AI Settings Tab */}
          {activeTab === 'ai' && (
            <form onSubmit={handleSaveAI} style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={16} color="#7c3aed" /> AI Credentials & Config
              </h2>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#a1a1aa', marginBottom: '5px' }}>
                  Groq API Key
                </label>
                <input
                  type="password"
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  placeholder="gsk_..."
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '8px',
                    color: '#fafafa',
                    outline: 'none',
                    fontFamily: 'monospace',
                  }}
                />
                <span style={{ fontSize: '11px', color: '#71717a', display: 'block', marginTop: '4px' }}>
                  Required for Llama 3.3, DeepSeek R1 models (from console.groq.com)
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#a1a1aa', marginBottom: '5px' }}>
                  OpenAI ChatGPT API Key
                </label>
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-proj-..."
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '8px',
                    color: '#fafafa',
                    outline: 'none',
                    fontFamily: 'monospace',
                  }}
                />
                <span style={{ fontSize: '11px', color: '#71717a', display: 'block', marginTop: '4px' }}>
                  Required for GPT-4o, GPT-4o-mini models (from platform.openai.com)
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#a1a1aa', marginBottom: '5px' }}>
                  Preferred AI Model
                </label>
                <select
                  value={preferredModel}
                  onChange={(e) => setPreferredModel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '13.5px',
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '8px',
                    color: '#fafafa',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="deepseek-r1-distill-llama-70b">DeepSeek R1 (Llama-based)</option>
                  <option value="llama-3.3-70b-versatile">Llama 3.3 70B (General Purpose)</option>
                  <option value="gpt-4o-mini">OpenAI GPT-4o Mini (Cost Efficient)</option>
                  <option value="gpt-4o">OpenAI GPT-4o (High Intelligence)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#fafafa' }}>Auto-Tagging</div>
                  <div style={{ fontSize: '11.5px', color: '#71717a' }}>Automatically categorize your research notes</div>
                </div>
                <input type="checkbox" defaultChecked style={{ width: '16px', height: '16px', accentColor: '#7c3aed', cursor: 'pointer' }} />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
                style={{
                  alignSelf: 'flex-start',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  fontSize: '13px',
                }}
              >
                {saving ? (
                  <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Save size={13} />
                )}
                Save Configuration
              </button>
            </form>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Bell size={16} color="#7c3aed" /> Notifications & Feeds
              </h2>
              
              {[
                { label: 'Intelligence Digest', desc: 'Periodic summary briefing of your research notes' },
                { label: 'Connection Alerts', desc: 'When the AI semantic model maps a new concept edge' },
                { label: 'Upload Finish Info', desc: 'When background document processing concludes' },
              ].map((item) => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#fafafa' }}>{item.label}</div>
                    <div style={{ fontSize: '11.5px', color: '#71717a' }}>{item.desc}</div>
                  </div>
                  <input type="checkbox" defaultChecked style={{ width: '16px', height: '16px', accentColor: '#7c3aed', cursor: 'pointer' }} />
                </div>
              ))}
            </div>
          )}

          {/* Data & Storage Tab */}
          {activeTab === 'data' && (
            <div style={{
              background: 'var(--color-bg-tertiary)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Database size={16} color="#7c3aed" /> Database Configuration
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  { key: 'Database Provider', val: 'SQLite (Zero Setup Local DB)' },
                  { key: 'AI Embeddings Storage', val: 'Prisma Client Mapping' },
                  { key: 'Active AI Router', val: groqKey || openaiKey ? 'Bring-Your-Own-Key' : 'Local Fallback Engine' },
                ].map((item) => (
                  <div key={item.key} style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: '#71717a' }}>{item.key}</span>
                    <span style={{ color: '#fafafa', fontWeight: 600 }}>{item.val}</span>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '16px', marginTop: '10px' }}>
                <button className="btn-secondary" style={{ color: '#ef4444', borderColor: 'rgba(239,68,68,0.15)', background: 'rgba(239,68,68,0.03)' }}>
                  Export Workspace Backup
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
