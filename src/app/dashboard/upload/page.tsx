'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload as UploadIcon, FileText, X, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { formatBytes } from '@/lib/utils';

interface UploadFile {
  file: File;
  status: 'pending' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
}

export default function UploadPage() {
  const [files, setFiles] = useState<UploadFile[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadFile[] = acceptedFiles.map((file) => ({
      file,
      status: 'pending',
      progress: 0,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 50 * 1024 * 1024,
  });

  const handleUpload = async (index: number) => {
    const uploadFile = files[index];
    if (!uploadFile || uploadFile.status !== 'pending') return;

    setFiles((prev) =>
      prev.map((f, i) =>
        i === index ? { ...f, status: 'uploading', progress: 0 } : f
      )
    );

    try {
      const formData = new FormData();
      formData.append('file', uploadFile.file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');

      setFiles((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, status: 'done', progress: 100 } : f
        )
      );
    } catch (error) {
      setFiles((prev) =>
        prev.map((f, i) =>
          i === index
            ? { ...f, status: 'error', error: 'Upload failed' }
            : f
        )
      );
    }
  };

  const handleUploadAll = () => {
    files.forEach((_, index) => {
      if (files[index].status === 'pending') {
        handleUpload(index);
      }
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const fileIcon = (name: string) => {
    if (name.endsWith('.pdf')) return '📄';
    if (name.endsWith('.md')) return '📝';
    if (name.endsWith('.docx')) return '📋';
    return '📎';
  };

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '720px', margin: '0 auto' }}>
      
      {/* Page Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '4px' }}>
          Upload Documents
        </h1>
        <p style={{ fontSize: '13.5px', color: '#64748b' }}>
          Upload reference PDFs, Markdown files, or DOCX records to index them in RAG.
        </p>
      </div>

      {/* Drag & Drop Zone */}
      <div
        {...getRootProps()}
        style={{
          border: isDragActive ? '2px dashed #7c3aed' : '2px dashed rgba(255,255,255,0.09)',
          background: isDragActive ? 'rgba(124,58,237,0.05)' : 'var(--color-bg-tertiary)',
          borderRadius: '16px',
          padding: '48px 24px',
          textAlign: 'center',
          cursor: 'pointer',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
          transition: 'all 0.2s ease-in-out',
        }}
        onMouseEnter={(e) => {
          if (!isDragActive) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)';
        }}
        onMouseLeave={(e) => {
          if (!isDragActive) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
        }}
      >
        <input {...getInputProps()} />
        <UploadIcon
          size={36}
          color={isDragActive ? '#8b5cf6' : '#52525b'}
          style={{ margin: '0 auto 16px', display: 'block' }}
        />
        {isDragActive ? (
          <p style={{ fontSize: '14.5px', fontWeight: 650, color: '#8b5cf6', margin: 0 }}>
            Drop the files here...
          </p>
        ) : (
          <>
            <p style={{ fontSize: '14.5px', fontWeight: 650, color: '#cbd5e1', margin: '0 0 6px' }}>
              Drag & drop document files here
            </p>
            <p style={{ fontSize: '12.5px', color: '#475569', margin: 0 }}>
              or click to browse local files (PDF, TXT, MD, DOCX · Max 50MB)
            </p>
          </>
        )}
      </div>

      {/* File Upload List */}
      {files.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 650, color: '#cbd5e1' }}>
              Queue ({files.length} document{files.length > 1 ? 's' : ''})
            </span>
            <button
              onClick={handleUploadAll}
              className="btn-primary"
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '7px 14px', fontSize: '12.5px', cursor: 'pointer',
              }}
              disabled={files.every((f) => f.status !== 'pending')}
            >
              <UploadIcon size={13} /> Upload All Queue
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {files.map((uploadFile, index) => (
              <div
                key={`${uploadFile.file.name}-${index}`}
                style={{
                  background: 'var(--color-bg-tertiary)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
                }}
              >
                <span style={{ fontSize: '18px', flexShrink: 0 }}>{fileIcon(uploadFile.file.name)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: '#f0f6ff', margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {uploadFile.file.name}
                  </p>
                  <p style={{ fontSize: '11px', color: '#475569', margin: 0 }}>
                    {formatBytes(uploadFile.file.size)}
                  </p>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {uploadFile.status === 'pending' && (
                    <button
                      onClick={() => handleUpload(index)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: '#8b5cf6', fontSize: '12px', fontWeight: 600,
                        padding: '4px 8px',
                      }}
                    >
                      Upload
                    </button>
                  )}
                  {uploadFile.status === 'uploading' && (
                    <Loader2 size={15} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
                  )}
                  {uploadFile.status === 'done' && (
                    <CheckCircle size={15} color="#34d399" />
                  )}
                  {uploadFile.status === 'error' && (
                    <AlertCircle size={15} color="#ef4444" aria-label={uploadFile.error} />
                  )}
                  
                  <button
                    onClick={() => removeFile(index)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: '#475569', padding: '4px', borderRadius: '6px',
                      display: 'flex', alignItems: 'center',
                      transition: 'color 0.15s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#cbd5e1'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#475569'}
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
