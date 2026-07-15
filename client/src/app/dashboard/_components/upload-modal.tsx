'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, X, FileText } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/nextjs';

export function UploadModal({ isOpen, onClose, onUploadSuccess }: { isOpen: boolean; onClose: () => void; onUploadSuccess: () => void }) {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { getToken } = useAuth();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    setSelectedFile(file);

    setIsUploading(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', file);

      await axios.post('http://localhost:4000/api/documents', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      onUploadSuccess();
      onClose();
      setSelectedFile(null);
    } catch (error) {
      console.error('Upload failed', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  }, [getToken, onClose, onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    maxFiles: 1
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-ink)]/30 backdrop-blur-sm p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-[var(--color-cream)] p-8 rounded-2xl notebook-border paper-shadow-lg animate-slide-up">

        <button
          onClick={() => { onClose(); setSelectedFile(null); }}
          className="absolute right-4 top-4 p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="mb-1 text-3xl font-handwriting font-bold text-[var(--color-ink)] text-center">
          Add to your journal
        </h2>
        <p className="mb-6 text-sm text-[var(--color-ink-muted)] text-center font-medium">
          Drop your study materials here
        </p>

        <div
          {...getRootProps()}
          className={`flex h-48 cursor-pointer flex-col items-center justify-center rounded-xl notebook-border transition-all p-6 ${
            isDragActive
              ? 'bg-[var(--color-sage-light)] border-[var(--color-sage)] scale-[1.02]'
              : 'bg-[var(--color-ivory)] hover:bg-[var(--color-warm-white)] hover:border-[var(--color-dusty-blue)]'
          }`}
        >
          <input {...getInputProps()} />
          {isUploading ? (
            <div className="flex flex-col items-center">
              <div className="h-10 w-10 animate-spin rounded-full border-[2.5px] border-[var(--color-sage)] border-t-transparent" />
              <p className="mt-4 font-handwriting text-xl text-[var(--color-ink)] font-bold">
                Processing your notes...
              </p>
              {selectedFile && (
                <p className="mt-1 text-xs text-[var(--color-ink-muted)] font-medium">{selectedFile.name}</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="p-3 bg-[var(--color-dusty-blue-light)] rounded-xl mb-4">
                <UploadCloud className="h-7 w-7 text-[var(--color-ink-light)]" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-bold text-[var(--color-ink)]">
                {isDragActive ? 'Drop it here!' : 'Click or drag to upload'}
              </p>
              <p className="mt-1.5 text-xs font-medium text-[var(--color-ink-muted)]">
                PDF, DOCX, or TXT — up to 10 MB
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
